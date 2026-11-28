/** Роды — только происхождение героя и невест. У родов нет черт и оценок. */
export const RUS: { id: string; name: string; zhuz: 'uly' | 'orta' | 'kishi' }[] = [
  { id: 'uisin', name: 'Үйсін', zhuz: 'uly' },
  { id: 'dulat', name: 'Дулат', zhuz: 'uly' },
  { id: 'alban', name: 'Албан', zhuz: 'uly' },
  { id: 'zhalaiyr', name: 'Жалайыр', zhuz: 'uly' },
  { id: 'argyn', name: 'Арғын', zhuz: 'orta' },
  { id: 'naiman', name: 'Найман', zhuz: 'orta' },
  { id: 'qypshaq', name: 'Қыпшақ', zhuz: 'orta' },
  { id: 'qongyrat', name: 'Қоңырат', zhuz: 'orta' },
  { id: 'kerei', name: 'Керей', zhuz: 'orta' },
  { id: 'baiuly', name: 'Байұлы', zhuz: 'kishi' },
  { id: 'alimuly', name: 'Әлімұлы', zhuz: 'kishi' },
  { id: 'zhetiru', name: 'Жетіру', zhuz: 'kishi' },
];

export function ruName(id: string): string {
  return RUS.find((r) => r.id === id)?.name ?? id;
}
