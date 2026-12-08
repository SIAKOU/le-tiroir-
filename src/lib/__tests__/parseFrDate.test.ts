import { parseFrDate } from '../date';

test('convertit une date française en ISO', () => {
  expect(parseFrDate('31/12/2027')).toBe('2027-12-31');
  expect(parseFrDate('01-02-2027')).toBe('2027-02-01');
  expect(parseFrDate('1.2.27')).toBe('2027-02-01');
});

test('refuse une date impossible ou vide', () => {
  expect(parseFrDate('31/02/2027')).toBeNull();
  expect(parseFrDate('')).toBeNull();
  expect(parseFrDate('demain')).toBeNull();
});
