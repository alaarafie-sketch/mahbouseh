/**
 * Traditional names of the rolls, higher die first. This is the only place to edit them.
 * TO BE CHECKED by a native player: spellings and names vary between cities.
 */
export const ROLL_NAMES: Readonly<Record<string, string>> = {
  '6-6': 'دوشيش',
  '5-5': 'دوبيش',
  '4-4': 'دورجي',
  '3-3': 'دوسه',
  '2-2': 'دوبارة',
  '1-1': 'هبّ يك',
  '6-5': 'شيش بيش',
  '6-4': 'شيش جهار',
  '6-3': 'شيش سيه',
  '6-2': 'شيش دو',
  '6-1': 'شيش يك',
  '5-4': 'بنج جهار',
  '5-3': 'بنج سيه',
  '5-2': 'بنج دو',
  '5-1': 'بنج يك',
  '4-3': 'جهار سيه',
  '4-2': 'جهار دو',
  '4-1': 'جهار يك',
  '3-2': 'سيه دو',
  '3-1': 'سيه يك',
  '2-1': 'دو يك',
};

export const rollName = (dice: readonly [number, number]): string =>
  ROLL_NAMES[`${Math.max(...dice)}-${Math.min(...dice)}`] ?? '';
