import { DEFAULT_CURRENCY, isSupportedCurrency, type CurrencyCode } from "@/constants/currencies";
import { ERROR_CODES, VALIDATION_ERRORS } from "@/constants/error-messages";
import { AUDIT_ACTIONS, AUDIT_ENTITIES } from "@/constants/types/audit.types";
import { AppError } from "@/lib/errors";
import preferenceRepository from "@/repositories/preference.repository";
import { logAuditEvent } from "@/services/audit.service";

async function getCurrency(userId: string): Promise<CurrencyCode> {
  const preference = await preferenceRepository.findByUserId(userId);
  return preference?.currency ?? DEFAULT_CURRENCY;
}

async function setCurrency(userId: string, currency: CurrencyCode): Promise<CurrencyCode> {
  if (!isSupportedCurrency(currency)) {
    throw new AppError(VALIDATION_ERRORS.INVALID_FIELD("currency"), 400, ERROR_CODES.INVALID_INPUT);
  }

  const saved = await preferenceRepository.upsertCurrency(userId, currency);

  await logAuditEvent({
    actorId: userId,
    action: AUDIT_ACTIONS.UPDATE,
    entity: AUDIT_ENTITIES.USER,
    entityId: userId,
    note: `Changed preferred currency to ${currency}`,
    metadata: { currency },
  });

  return saved;
}

const preferenceService = {
  getCurrency,
  setCurrency,
};

export default preferenceService;
