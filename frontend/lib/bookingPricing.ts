export const servicePrices: Record<string, number | null> = {
  "Used Car Inspection": Number.isSafeInteger(Number(process.env.USED_CAR_INSPECTION_AMOUNT_PAISE)) && Number(process.env.USED_CAR_INSPECTION_AMOUNT_PAISE) > 0 ? Number(process.env.USED_CAR_INSPECTION_AMOUNT_PAISE) : null,
  "New Car PDI Inspection": Number.isSafeInteger(Number(process.env.NEW_CAR_PDI_INSPECTION_AMOUNT_PAISE)) && Number(process.env.NEW_CAR_PDI_INSPECTION_AMOUNT_PAISE) > 0 ? Number(process.env.NEW_CAR_PDI_INSPECTION_AMOUNT_PAISE) : null,
};
