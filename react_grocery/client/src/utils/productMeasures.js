const getFirstDefinedValue = (...values) =>
  values.find((value) => value !== undefined && value !== null && String(value).trim() !== "");

const formatMeasureValue = (value) => {
  const trimmedValue = String(value).trim();
  const numericValue = Number(trimmedValue);

  if (!Number.isFinite(numericValue)) {
    return trimmedValue;
  }

  return numericValue.toString();
};

export const formatProductMeasure = (product, fallback = "1 unit") => {
  if (!product || typeof product !== "object") {
    return fallback;
  }

  const quantity = getFirstDefinedValue(
    product.weight_quantity,
    product.weight,
    product.pack_quantity
  );
  const unit = getFirstDefinedValue(
    product.weight_unit,
    product.unit,
    product.pack_unit
  );

  if (quantity && unit) {
    return `${formatMeasureValue(quantity)} ${String(unit).trim()}`;
  }

  if (quantity) {
    return formatMeasureValue(quantity);
  }

  if (unit) {
    return String(unit).trim();
  }

  const legacyMeasure = getFirstDefinedValue(
    product.pack_size,
    product.measure,
    product.size
  );

  return legacyMeasure ? String(legacyMeasure).trim() : fallback;
};
