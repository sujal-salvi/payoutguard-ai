/**
 * PayoutGuard AI — Plain Language & Label Dictionary
 * Designed specifically for restaurant owners and managers in India.
 * Translates financial, software, and accounting jargon into simple, conversational English.
 */

export interface FriendlyLabel {
  simple: string;
  technicalTerm: string;
  explanation: string;
  plain?: string;
  technical?: string;
}

const createLabel = (simple: string, technicalTerm: string, explanation: string): FriendlyLabel => ({
  simple,
  technicalTerm,
  explanation,
  plain: simple,
  technical: technicalTerm,
});

export const LABELS: Record<string, FriendlyLabel> = {
  // Navigation
  dashboard: createLabel('My Business Overview', 'Dashboard', 'Quick summary of your orders, payouts, and any payment differences.'),
  audit: createLabel('Check My Payouts', 'Audit Center', 'Upload your Zomato or Swiggy reports to verify every order and deduction.'),
  transactions: createLabel('All Orders & Payments', 'Transactions Ledger', 'A list of every customer order and how much money the platform sent you.'),
  moneyTrail: createLabel('Where Did My Money Go?', 'Money Trail (Reconciliation)', 'Step-by-step breakdown of what was deducted from each order and why.'),
  disputes: createLabel('Payment Issues & Claims', 'Dispute Management', 'Claim letters ready to send to Zomato or Swiggy to get your money back.'),
  analytics: createLabel('Business Insights', 'Analytics & Trends', 'Understand your food sales, platform charges, and your true take-home earnings.'),
  terms: createLabel('My Platform Rates & Agreement', 'Commercial Terms & Contracts', 'The commission and fee percentages agreed in your contract with Zomato and Swiggy.'),
  copilot: createLabel('Ask PayoutGuard', 'AI Copilot', 'Ask any question in simple words about your orders, deductions, or payments.'),

  // Key Financial Metrics
  expectedPayout: createLabel('Money You Should Receive', 'Expected Payout (Net Entitlement)', 'Total customer order value minus your agreed platform commission, gateway fee, and GST.'),
  actualPayout: createLabel('Money Received', 'Actual Credited (Bank Settlement)', 'The actual money deposited into your restaurant bank account according to platform payment reports.'),
  differenceAmount: createLabel('Payment Difference', 'Discrepancy / Variance Gap', 'The difference between the money you should have received and what was actually paid.'),
  confirmedMismatch: createLabel('Confirmed Payment Difference', 'Verified Mismatch', 'We checked your agreed contract rates and verified that the platform deducted extra money.'),
  verifiedMismatch: createLabel('Confirmed Payment Difference', 'Verified Mismatch', 'We checked your agreed contract rates and verified that the platform deducted extra money.'),
  grossAmount: createLabel('Total Order Amount', 'Gross Order Value (Bill Amount)', 'The total food bill amount ordered by the customer before any deductions.'),
  grossOrderValue: createLabel('Total Order Amount', 'Gross Order Value (Bill Amount)', 'The total food bill amount ordered by the customer before any deductions.'),
  effectiveDeduction: createLabel('Total Percentage Charged by Platform', 'Effective Platform Deduction / Take Rate', 'The total cut kept by the platform including commission, delivery fees, gateway fees, and taxes.'),
  reconciliationRate: createLabel('Payment Match Rate', 'Reconciliation Completion Rate', 'Percentage of orders where the platform paid the exact agreed amount within ₹1.00 tolerance.'),
  commission: createLabel("Platform's Share", 'Commission Rate', 'Contractual fee charged by Zomato or Swiggy for listing your restaurant and delivering food.'),
  pgFee: createLabel('Online Payment Fee', 'Payment Gateway (PG) Fee', 'Fee charged for processing customer online payments (usually 2% of customer bill).'),
  paymentGatewayFee: createLabel('Online Payment Fee', 'Payment Gateway (PG) Fee', 'Fee charged for processing customer online payments (usually 2% of customer bill).'),
  gstFee: createLabel('GST on Platform Fees', 'GST on Aggregator Fees (18%)', 'Standard 18% government tax applied only on the platform share and payment fees, not your food.'),
  gstOnAggregatorFees: createLabel('GST on Platform Fees', 'GST on Aggregator Fees (18%)', 'Standard 18% government tax applied only on the platform share and payment fees, not your food.'),
  discountBurden: createLabel('Discount Paid by You', 'Restaurant-Funded Discount', 'Customer discount or promo code amount funded by your restaurant according to your agreement.'),
  claimDraft: createLabel('Claim Letter Draft', 'Dispute Draft Package', 'Ready-to-send dispute letter with proof references to send to merchant support.')
};

/**
 * Friendly descriptions for the 5 classification statuses
 */
export const CLASSIFICATION_FRIENDLY: Record<string, {
  label: string;
  badge: string;
  description: string;
  nextStep: string;
  desc?: string;
}> = {
  reconciled: {
    label: 'Payment Matched Exactly',
    badge: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    description: 'Every rupee matches your agreed contract rates within ₹1.00 tolerance.',
    desc: 'Every rupee matches your agreed contract rates within ₹1.00 tolerance.',
    nextStep: 'No action needed. Payment is verified and accounted for.'
  },
  verified_mismatch: {
    label: 'Confirmed Payment Difference',
    badge: 'bg-rose-100 text-rose-800 border-rose-200',
    description: 'We checked your contract rates against the platform report and found an extra deduction.',
    desc: 'We checked your contract rates against the platform report and found an extra deduction.',
    nextStep: 'Prepare and send a claim letter to recover this amount from platform support.'
  },
  potential_discrepancy: {
    label: 'Needs Checking',
    badge: 'bg-amber-100 text-amber-800 border-amber-200',
    description: 'The payout is slightly different from expected and needs a quick manual review.',
    desc: 'The payout is slightly different from expected and needs a quick manual review.',
    nextStep: 'Check the order breakdown to see if special discounts or fees were applied.'
  },
  insufficient_evidence: {
    label: 'Not Enough Information Yet',
    badge: 'bg-purple-100 text-purple-800 border-purple-200',
    description: 'Some deduction or tax rows are missing in the report downloaded from the platform.',
    nextStep: 'Download the complete itemized settlement report from the merchant portal.'
  },
  pending_settlement: {
    label: 'Payment Found in Another Period',
    badge: 'bg-blue-100 text-blue-800 border-blue-200',
    description: 'This order was delivered near the weekly cutoff date and settled in the next payout batch.',
    nextStep: 'Check your next week payment report. This is usually not a lost payment.'
  }
};

/**
 * Friendly explanations for discrepancy categories
 */
export const CATEGORY_FRIENDLY: Record<string, {
  label: string;
  explanation: string;
  nextStep: string;
}> = {
  commission_overcharge: {
    label: "Platform Took Extra Share",
    explanation: "The platform charged more than your agreed contract percentage on this order.",
    nextStep: "Send a claim letter quoting your contract agreement clause to get a refund."
  },
  missing_settlement: {
    label: "Order Payment Not Found",
    explanation: "This order was delivered to the customer, but the platform has not included it in any payment statement.",
    nextStep: "Ask the merchant partner support team for the missing UTR bank transfer number."
  },
  unauthorized_deduction: {
    label: "Unexpected Fee Deducted",
    explanation: "An extra penalty, delivery, or operational charge was deducted without clear contract authorization.",
    nextStep: "Request an itemized explanation from merchant support."
  },
  duplicate_deduction: {
    label: "Charged Twice for Same Fee",
    explanation: "The same commission or service charge was deducted more than once for this single order.",
    nextStep: "Claim an immediate reversal of the duplicate charge."
  },
  delayed_settlement: {
    label: "Late Payment",
    explanation: "The order was paid after the standard T+3 to T+7 bank settlement window.",
    nextStep: "Check if the amount has now arrived in your bank account."
  },
  cross_period_resolved: {
    label: "Payment Found in Another Period",
    explanation: "This order was delivered near the cutoff date and settled in the next weekly payout cycle.",
    nextStep: "No action needed — payment is safely accounted for in the subsequent batch."
  },
  reconciled_exact: {
    label: "Perfect Match",
    explanation: "Every rupee matches your agreed contract rates.",
    nextStep: "No action needed."
  },
  tax_mismatch: {
    label: "GST Calculation Difference",
    explanation: "GST applied on platform fees does not match the standard 18% rate.",
    nextStep: "Review the tax invoice issued by the platform for this order."
  },
  incorrect_discount_funding: {
    label: "Wrong Discount Deduction",
    explanation: "A promotional discount was deducted entirely from your payout instead of platform sharing.",
    nextStep: "Verify discount terms under your active agreement."
  }
};

/**
 * Priority levels in friendly terms
 */
export const PRIORITY_FRIENDLY: Record<string, {
  label: string;
  badge: string;
  description: string;
}> = {
  critical: {
    label: 'Urgent: Claim Now',
    badge: 'bg-rose-100 text-rose-800 border-rose-300 font-bold',
    description: 'High money difference or dispute deadline closing soon.'
  },
  high: {
    label: 'Important: Action Needed',
    badge: 'bg-amber-100 text-amber-800 border-amber-300 font-semibold',
    description: 'Confirmed difference that can be recovered.'
  },
  medium: {
    label: 'Moderate Difference',
    badge: 'bg-blue-100 text-blue-800 border-blue-300 font-medium',
    description: 'Small fee or tax difference to check.'
  },
  low: {
    label: 'Low Priority / Minor',
    badge: 'bg-slate-100 text-slate-700 border-slate-300 font-medium',
    description: 'Minor variance or informational record.'
  }
};

/**
 * Dispute status in friendly restaurant language
 */
export const DISPUTE_STATUS_FRIENDLY: Record<string, {
  label: string;
  badge: string;
  description: string;
}> = {
  draft: {
    label: 'Saved Draft',
    badge: 'bg-slate-100 text-slate-700 border-slate-300',
    description: 'Claim letter prepared and saved, waiting for you to review.'
  },
  ready_for_submission: {
    label: 'Ready to Send',
    badge: 'bg-blue-100 text-blue-800 border-blue-300',
    description: 'Proof attached and ready to submit to merchant support.'
  },
  submitted: {
    label: 'Sent to Platform',
    badge: 'bg-amber-100 text-amber-800 border-amber-300',
    description: 'Sent to Zomato or Swiggy. Ticket open.'
  },
  under_review: {
    label: 'Platform Checking',
    badge: 'bg-purple-100 text-purple-800 border-purple-300',
    description: 'The platform finance team is currently reviewing your claim.'
  },
  accepted: {
    label: 'Platform Agreed & Approved',
    badge: 'bg-emerald-100 text-emerald-800 border-emerald-300',
    description: 'The platform accepted the difference and approved credit adjustment.'
  },
  rejected: {
    label: 'Platform Declined',
    badge: 'bg-rose-100 text-rose-800 border-rose-300',
    description: 'The platform disagreed. Check their reason and reply with extra proof.'
  },
  resolved: {
    label: 'Money Settled & Paid',
    badge: 'bg-emerald-100 text-emerald-800 border-emerald-300',
    description: 'The difference has been refunded to your bank account.'
  },
  closed: {
    label: 'Closed',
    badge: 'bg-slate-100 text-slate-600 border-slate-300',
    description: 'Claim case is closed.'
  }
};
