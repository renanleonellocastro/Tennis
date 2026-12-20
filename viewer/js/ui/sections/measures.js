// A metric of one player as the page writes it: "73%" with "41 of 56" under it, or a plain count.
export function valueText(measure, { t, format }) {
  if (!measure.isRatio) {
    return format.number(measure.value);
  }
  return measure.value === null ? t.noneYet : format.percent(measure.value);
}

export function partsText(measure, { t }) {
  if (!measure.isRatio) {
    return '';
  }
  return measure.of === 0 ? t.noAttempts : t.partsOf({ count: measure.count, of: measure.of });
}
