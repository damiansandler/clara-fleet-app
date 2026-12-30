import { expect, test } from 'vitest';
import { companyOf } from '../src/data/company';
import { filesIn, read, SAMPLE_DIR } from './helpers';
const from = (...names) => companyOf(names.map((legalEntity) => ({ legalEntity })));
test('names the company with what its legal names share', () => {
    expect(companyOf(read(filesIn(SAMPLE_DIR)).dataset.fleets)).toEqual({ name: 'Serra Alta' });
    expect(from('Pampa Logística SA', 'Pampa Logística SA')).toEqual({ name: 'Pampa Logística SA' });
    expect(from('Grupo Andes', 'GRUPO ANDES Norte SA')).toEqual({ name: 'Grupo Andes' });
});
test('counts the companies when they share no name', () => {
    expect(from('Pampa Logística SA', 'Otra Razón Ltda')).toEqual({ count: 2 });
    expect(from('Transportes del Norte', 'Transportes del Sur', 'Transportes Lima')).toEqual({ count: 3 });
    expect(from('', '')).toEqual({ count: 0 });
});
