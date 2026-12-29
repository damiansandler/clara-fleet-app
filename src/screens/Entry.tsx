import { LayoutGrid, Smartphone, Upload } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useApp } from '@/app-state'
import { Actions, Button, Card, Dialog, Field, LinkButton, Option } from '@/components/ui'
import { dateRange, list, number } from '@/lib/format'
import { go } from '@/lib/router'
import { drivers } from '@/rules/new-request'
import { UploadDialog } from './UploadDialog'

export function Entry() {
  const { t } = useTranslation()
  const { model, isSample, work, persistent, replaceData } = useApp()
  const [dialog, setDialog] = useState<'upload' | 'back' | null>(null)
  const { data } = model
  const touched = !isSample || work.requests.length > 0 || Object.keys(work.limits).length > 0
  const companies = [...new Set(data.fleets.map((f) => f.legalEntity).filter(Boolean))]
  const counts = [
    t('units.fleets', { count: data.fleets.length, n: number(data.fleets.length) }),
    t('units.vehicles', { count: data.vehicles.length, n: number(data.vehicles.length) }),
    t('units.purchases', { count: model.purchases.length, n: number(model.purchases.length) }),
    dateRange(model.period.from, model.period.to),
  ]

  return (
    <main className="mx-auto grid max-w-[880px] gap-7 px-4 pt-7 pb-12 md:px-6 md:pt-12 md:pb-18">
      <div>
        <h1 className="text-[32px]/[38px]">{t('app.name')}</h1>
        <p className="mt-1 text-base text-subtle-foreground">{t('entry.tagline')}</p>
      </div>

      <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-muted p-5">
        <div className="grid flex-[1_1_320px] gap-1">
          <h2>{t(isSample ? 'entry.loadedSample' : 'entry.loadedOwn')}</h2>
          {companies.length > 0 && <p>{list(companies.slice(0, 4))}</p>}
          <p className="text-subtle-foreground">{counts.join(' · ')}</p>
          <p className="text-[13px] text-subtle-foreground">{t('entry.uploadNote')}</p>
          {!persistent && <p className="text-[13px] font-medium">{t('upload.memory')}</p>}
        </div>
        <div className="grid justify-items-start gap-2">
          <Button variant="secondary" onClick={() => setDialog('upload')}>
            <Upload className="size-[18px]" strokeWidth={1.5} aria-hidden />
            {t('entry.upload')}
          </Button>
          {touched && <LinkButton onClick={() => setDialog('back')}>{t('entry.back')}</LinkButton>}
        </div>
      </section>

      <section>
        <h2>{t('entry.how')}</h2>
        <p className="text-subtle-foreground">{t('entry.noPassword')}</p>
        <div className="mt-3 grid items-start gap-4 md:grid-cols-2">
          <Card className="grid gap-3 shadow-card">
            <RoleIcon icon={LayoutGrid} />
            <div>
              <h3 className="text-lg font-semibold">{t('entry.admin')}</h3>
              <p className="text-subtle-foreground">{t('entry.adminText')}</p>
            </div>
            <Button onClick={() => go('admin')}>{t('entry.enterAdmin')}</Button>
          </Card>
          <DriverCard key={model.closing + data.assignments.length} />
        </div>
      </section>

      <UploadDialog open={dialog === 'upload'} onClose={() => setDialog(null)} />
      <Dialog open={dialog === 'back'} onClose={() => setDialog(null)} title={t('entry.backTitle')}>
        <p>{t('entry.backText')}</p>
        <Actions>
          <Button variant="secondary" onClick={() => setDialog(null)}>
            {t('app.cancel')}
          </Button>
          <Button onClick={() => replaceData(null).then(() => setDialog(null))}>{t('entry.backConfirm')}</Button>
        </Actions>
      </Dialog>
    </main>
  )
}

const RoleIcon = ({ icon: Icon }: { icon: typeof LayoutGrid }) => (
  <span className="grid size-10 place-items-center rounded-lg bg-accent">
    <Icon className="size-[18px]" strokeWidth={1.5} aria-hidden />
  </span>
)

const plain = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

function DriverCard() {
  const { t } = useTranslation()
  const { model } = useApp()
  const people = useMemo(
    () =>
      drivers(model).map((d) => {
        const vehicles = [...new Set(d.options.map((o) => o.vehicleId))].map((id) => model.look.vehicles.get(id)!)
        const about = vehicles.map((v) => `${v.model} · ${v.plate}`).join(' / ')
        return { id: d.id, name: d.name, about, search: plain(`${d.name} ${about}`) }
      }),
    [model],
  )
  const [search, setSearch] = useState('')
  const [chosen, setChosen] = useState(people[0]?.id ?? '')
  const shown = people.filter((p) => p.search.includes(plain(search.trim())))
  // The button always enters as someone who is in sight.
  const driver = shown.find((p) => p.id === chosen) ?? shown[0]

  return (
    <Card className="grid gap-3 shadow-card">
      <RoleIcon icon={Smartphone} />
      <div>
        <h3 className="text-lg font-semibold">{t('entry.driver')}</h3>
        <p className="text-subtle-foreground">{t('entry.driverText')}</p>
      </div>
      {people.length === 0 ? (
        <p>{t('entry.noDrivers')}</p>
      ) : (
        <>
          <Field
            id="driver-search"
            type="search"
            label={t('entry.who')}
            placeholder={t('entry.search')}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <fieldset className="-mx-1 grid max-h-[216px] gap-2 overflow-y-auto p-1">
            <legend className="sr-only">{t('entry.who')}</legend>
            {shown.map((p) => (
              <Option key={p.id} name="driver" value={p.id} checked={p.id === driver?.id} onChange={() => setChosen(p.id)}>
                <b className="block font-semibold">{p.name}</b>
                <span className="block text-[13px] text-subtle-foreground">{p.about}</span>
              </Option>
            ))}
            {!shown.length && <p className="py-2">{t('entry.noMatch')}</p>}
          </fieldset>
          <Button disabled={!driver} onClick={() => driver && go(`conductor/${encodeURIComponent(driver.id)}`)}>
            {t('entry.enterDriver')}
          </Button>
        </>
      )}
    </Card>
  )
}
