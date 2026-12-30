import { Fragment as _Fragment, jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useApp } from '@/app-state';
import { Actions, Alert, Button, Dialog } from '@/components/ui';
import { buildModel } from '@/data/model';
import { FILE_NAMES, readFiles } from '@/data/read-files';
import { readChosen } from '@/data/sample';
import { dateRange, list, number } from '@/lib/format';
export function UploadDialog({ open, onClose }) {
    const { t } = useTranslation();
    const { replaceData } = useApp();
    const [step, setStep] = useState({ name: 'choose' });
    const folder = useRef(null);
    const loose = useRef(null);
    const close = () => {
        onClose();
        setStep({ name: 'choose' });
    };
    const read = async (input) => {
        const files = [...(input.files ?? [])];
        input.value = ''; // so choosing the same folder again works
        if (!files.length)
            return;
        setStep({ name: 'reading' });
        try {
            const result = readFiles(await readChosen(files));
            // The new data is worked out before touching the current one. If something fails, nothing changed.
            if (result.ok)
                setStep({ name: 'confirm', result, model: buildModel(result.dataset) });
            else
                setStep({ name: 'bad', problems: result.problems });
        }
        catch {
            setStep({ name: 'bad', problems: null });
        }
    };
    const titles = {
        choose: 'upload.title',
        reading: 'upload.title',
        bad: 'upload.badTitle',
        confirm: 'upload.replaceTitle',
        done: 'upload.okTitle',
    };
    const picker = (_jsxs(_Fragment, { children: [_jsx("input", { ref: folder, type: "file", multiple: true, hidden: true, "data-testid": "folder", webkitdirectory: '', onChange: (e) => read(e.currentTarget) }), _jsx("input", { ref: loose, type: "file", multiple: true, hidden: true, "data-testid": "files", onChange: (e) => read(e.currentTarget) })] }));
    return (_jsxs(Dialog, { open: open, onClose: close, title: t(titles[step.name]), children: [picker, step.name === 'choose' && (_jsxs(_Fragment, { children: [_jsx("p", { children: t('upload.intro') }), _jsxs("div", { className: "rounded-lg bg-muted px-4 py-3", children: [_jsx("p", { className: "text-[13px] font-semibold", children: t('upload.files') }), _jsx("p", { className: "text-[13px] text-muted-foreground", children: FILE_NAMES.join(', ') })] }), _jsx("p", { className: "text-subtle-foreground", children: t('upload.private') }), _jsxs(Actions, { children: [_jsx(Button, { variant: "secondary", onClick: close, children: t('app.cancel') }), _jsx(Button, { variant: "secondary", onClick: () => loose.current?.click(), children: t('upload.loose') }), _jsx(Button, { onClick: () => folder.current?.click(), children: t('upload.folder') })] })] })), step.name === 'reading' && _jsx("p", { role: "status", children: t('upload.reading') }), step.name === 'bad' && (_jsxs(_Fragment, { children: [_jsx(Alert, { tone: "destructive", children: _jsxs("ul", { className: "grid gap-1", children: [(step.problems ?? []).map((p) => (_jsx("li", { children: t(`upload.${p.kind}`, { ...p }) }, JSON.stringify(p)))), !step.problems && _jsx("li", { children: t('upload.unreadable') })] }) }), _jsx("p", { children: t('upload.keep') }), _jsxs(Actions, { children: [_jsx(Button, { variant: "secondary", onClick: close, children: t('upload.stay') }), _jsx(Button, { onClick: () => setStep({ name: 'choose' }), children: t('upload.again') })] })] })), step.name === 'confirm' && (_jsxs(_Fragment, { children: [_jsx("p", { children: t('upload.found') }), _jsx(Found, { ...step }), _jsx(Alert, { tone: "warning", children: _jsx("p", { children: t('upload.deletes') }) }), _jsxs(Actions, { children: [_jsx(Button, { variant: "secondary", onClick: close, children: t('app.cancel') }), _jsx(Button, { onClick: async () => {
                                    await replaceData(step.result.dataset);
                                    setStep({ ...step, name: 'done' });
                                }, children: t('upload.replace') })] })] })), step.name === 'done' && (_jsxs(_Fragment, { children: [_jsx(Found, { ...step }), _jsx(Actions, { children: _jsx(Button, { onClick: close, children: t('app.done') }) })] }))] }));
}
function Found({ result, model }) {
    const { t } = useTranslation();
    const { fleets, vehicles } = result.dataset;
    const used = new Set([...vehicles.map((v) => v.fleetId), ...model.purchases.map((p) => p.op.fleetId)]);
    const empty = fleets.filter((f) => !used.has(f.id));
    const row = (label, value) => (_jsxs("div", { className: "flex justify-between gap-4", children: [_jsx("dt", { className: "text-muted-foreground", children: label }), _jsx("dd", { className: "text-right font-medium", children: value })] }));
    const notes = [
        ...result.skipped.map((s) => t('upload.skipped', { count: s.count, n: number(s.count), file: s.file })),
        ...result.missingOptional.map((file) => t('upload.optional', { file })),
        ...(result.unknownRules.length ? [t('upload.unknownRules', { rules: result.unknownRules.join(', ') })] : []),
        ...(empty.length
            ? [t('upload.emptyFleets', { count: empty.length, n: number(empty.length), list: list(empty.map((f) => f.name)) })]
            : []),
    ];
    return (_jsxs(_Fragment, { children: [_jsxs("dl", { className: "grid gap-2 tabular-nums", children: [row(t('upload.fleets'), number(fleets.length)), row(t('upload.vehicles'), number(vehicles.length)), row(t('upload.purchases'), number(model.purchases.length)), row(t('upload.dates'), dateRange(model.period.from, model.period.to))] }), notes.length > 0 && (_jsx("ul", { className: "grid gap-1 text-[13px] text-subtle-foreground", children: notes.map((n) => (_jsx("li", { children: n }, n))) }))] }));
}
