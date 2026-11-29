import { sheetNumber } from './sheet-values';

export const prescriptionText = (value: string) => value.trim().replace(/[٠-٩۰-۹]/g, digit => String(digit.charCodeAt(0) & 15))
  .replace(/\s*(?:~|–|—|\bto\b|إلى|الى)\s*/gi, '-');

export function restSeconds(value: string) {
  const text = prescriptionText(value);
  if (!text) return null;
  const clock = /^(\d+):(\d{2})$/.exec(text);
  let seconds: number;
  if (clock) {
    if (Number(clock[2]) > 59) throw new Error('invalidRest');
    seconds = Number(clock[1]) * 60 + Number(clock[2]);
  } else {
    const minutes = /^(\d+(?:[.,]\d+)?)\s*(?:min(?:ute)?s?|دقيقة|دقايق|دقائق|د)$/i.exec(text);
    seconds = minutes ? sheetNumber(minutes[1], 0, 15) * 60
      : sheetNumber(text.replace(/\s*(?:seconds?|secs?|s|ثانية|ثواني|ثوان|ث)\s*$/i, ''), 0, 900, true);
  }
  if (!Number.isInteger(seconds) || seconds < 0 || seconds > 900 || seconds % 15 !== 0) throw new Error('invalidRest');
  return seconds;
}
