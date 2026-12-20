export type PaidGenerationApproval = {
  approvalToken?: string;
};

/**
 * Server-side kill switch. This deliberately defaults to deny.
 * A future authenticated approval flow must issue a short-lived, per-job token;
 * never accept a browser-supplied boolean as proof of approval.
 */
export function assertPaidGenerationAllowed(approval: PaidGenerationApproval): void {
  const enabled = process.env.KREOVIO_PAID_GENERATION_ENABLED === "true";
  const expectedToken = process.env.KREOVIO_PAID_APPROVAL_TOKEN;

  if (!enabled || !expectedToken || !approval.approvalToken) {
    throw new Error("Paid generation is disabled. Explicit approval and server configuration are required.");
  }

  if (approval.approvalToken !== expectedToken) {
    throw new Error("Paid generation approval could not be verified.");
  }
}
