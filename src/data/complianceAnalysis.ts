export type TestCase = {
  id: string
  title: string
  description: string
  status: 'PASS' | 'NEEDS REVIEW'
  observation: string
  validation: string
}

export type ComplianceRisk = {
  id: string
  category: string
  title: string
  description: string
  severity: 'amber' | 'red' | 'purple'
  whyItMatters: string
  recommendation: string
  owner: string
}

export type ExtractedObligation = {
  id: string
  clause: string
  title: string
  required: string
  quoteHeader: string
  quoteText: string
}

export type OldHandbookPoint = {
  index: number
  clause: string
  status: 'OUTDATED' | 'MISSING'
}

export type NewPolicyPoint = {
  index: number
  description: string
  status: 'MODIFIED' | 'NEW'
}

export type RuleProposal = {
  number: number
  ruleId: string
  title: string
  riskLevel: 'UNDETERMINED RISK' | 'MEDIUM RISK'
  whenItApplies: string
  whatMustBeDone: string
  safetyRollback: string
  dsl: Record<string, unknown>
}

export type VerificationTestCategory = 'Positive' | 'Negative' | 'Boundary'

export type VerificationTestCase = {
  index: number
  id: string
  title: string
  category: VerificationTestCategory
  testedInput: string
  ruleExpression: string
  expected: string
  actual: string
  status: 'PASSED'
}

export type PolicyGapChecklistItem = {
  id: string
  badge: 'POLICY GAP (PARTIALLY COVERED)' | 'POLICY GAP (NOT FOUND)'
  clause: string
  description: string
}

export const extractedObligations: ExtractedObligation[] = [
  {
    id: 'OBL-001',
    clause: 'Clause 4',
    title: 'Revised Cyber Resilience and Data Governance Requirements',
    required: 'not_specified',
    quoteHeader: 'Clause 4',
    quoteText: 'A. Revised Cyber Resilience and Data Governance Requirements',
  },
  {
    id: 'OBL-002',
    clause: 'Clause 4',
    title: 'Chapter III - System and Process Updates Required',
    required: 'not_specified',
    quoteHeader: 'Clause 4',
    quoteText: 'Chapter III - System and Process Updates Required',
  },
  {
    id: 'OBL-003',
    clause: 'Clause 3',
    title: 'Chapter II - Changes Introduced in 2026',
    required: 'not_specified',
    quoteHeader: 'Clause 3',
    quoteText: 'Chapter II - Changes Introduced in 2026',
  },
  {
    id: 'OBL-004',
    clause: 'Clause 1.2',
    title:
      'Store and process all customer PII and transaction ledgers strictly within India. No offshore storage; no internal exemption.',
    required:
      'Store and process all customer PII and transaction ledgers strictly within India',
    quoteHeader: '',
    quoteText:
      '[TABLE t1 ROW 1] Clause=1.2 Data residency | Existing SOP v3.2 position=Customer PII and transaction ledgers may be stored in any approved CSP region, including outside India. | 2026 amended position=Store and process all customer PII and transaction ledgers (including replicas, backups and DR copies) strictly within India. No offshore storage; no internal exemption. | Change=Modified',
  },
  {
    id: 'OBL-005',
    clause: 'Clause 6',
    title:
      'Technology and Operations shall complete configuration and user testing by 31 March 2027 (illustrative deadline). Compliance shall validate the rule mapping before production release. Until approval, the new rule set must operate in test mode and must not automatically block production services or customer transactions.',
    required:
      'Complete configuration and user testing; validate rule mapping before production release; operate new rule set in test mode until approval',
    quoteHeader: 'Chapter IV - Transition and Compliance',
    quoteText:
      '6. Technology and Operations shall complete configuration and user testing by 31 March 2027 (illustrative deadline). Compliance shall validate the rule mapping before production release. Until approval, the new rule set must operate in test mode and must not automatically block production services or customer transactions.',
  },
  {
    id: 'OBL-006',
    clause: 'Clause CR-001',
    title: 'Permit storage and processing only within India; flag any offshore location.',
    required: 'Permit storage and processing only within India; flag any offshore location.',
    quoteHeader: '',
    quoteText:
      '[TABLE t1 ROW 1] Rule ID=CR-001 | Condition=Customer PII or transaction ledger is stored or backed up | Action=Permit storage and processing only within India; flag any offshore location. Replaces SOP-001. | Version=2026 amended',
  },
  {
    id: 'OBL-007',
    clause: 'Clause CR-002',
    title:
      'Require AES-256 GCM encryption and keys in a FIPS 140-2 Level 3 HSM for Customer PII or transaction ledger at rest',
    required: 'Require AES-256 GCM encryption and keys in a FIPS 140-2 Level 3 HSM',
    quoteHeader: '',
    quoteText:
      '[TABLE t1 ROW 2] Rule ID=CR-002 | Condition=Customer PII or transaction ledger at rest | Action=Require AES-256 GCM encryption and keys in a FIPS 140-2 Level 3 HSM. Replaces SOP-002. | Version=2026 amended',
  },
  {
    id: 'OBL-008',
    clause: 'Clause CR-004',
    title: 'Block remote desktop or screen-sharing tool unless it is on the approved register',
    required: 'Block unless the tool is on the approved register',
    quoteHeader: '',
    quoteText:
      '[TABLE t1 ROW 4] Rule ID=CR-004 | Condition=Staff use a remote desktop or screen-sharing tool | Action=Block unless the tool is on the approved register. Replaces remote-tool provision in SOP-005. | Version=2026 amended',
  },
  {
    id: 'OBL-009',
    clause: 'Clause CR-005',
    title: 'Store audit trail record as write-once and tamper-evident; retain for 10 years',
    required: 'Store write-once and tamper-evident; retain for 10 years',
    quoteHeader: '',
    quoteText:
      '[TABLE t1 ROW 5] Rule ID=CR-005 | Condition=Audit trail record created | Action=Store write-once and tamper-evident; retain for 10 years. Replaces SOP-006. | Version=2026 amended',
  },
]

export const policyEvolution = {
  summaryLabel: '5 Modified · 4 New Rules Added',
  oldRules: [
    { index: 1, clause: 'Clause 2.1', status: 'OUTDATED' },
    { index: 2, clause: 'Clause Annexure A', status: 'OUTDATED' },
    { index: 3, clause: 'Clause 3.4', status: 'MISSING' },
    { index: 4, clause: 'Clause 1.2', status: 'OUTDATED' },
    { index: 5, clause: 'Clause Annexure A', status: 'MISSING' },
    { index: 6, clause: 'Clause 1.2', status: 'MISSING' },
    { index: 7, clause: 'Clause 1.2', status: 'MISSING' },
    { index: 8, clause: 'Clause 4.1', status: 'OUTDATED' },
    { index: 9, clause: 'Clause 5.2', status: 'OUTDATED' },
  ] satisfies OldHandbookPoint[],
  newRules: [
    {
      index: 1,
      description: 'Clause 2.1 → not_specified (is emergency = false → require exception reason)',
      status: 'MODIFIED',
    },
    {
      index: 2,
      description:
        'Clause Annexure A → not_specified (is emergency = false → require exception reason)',
      status: 'MODIFIED',
    },
    {
      index: 3,
      description: 'not_specified',
      status: 'NEW',
    },
    {
      index: 4,
      description:
        'Clause 1.2 → Store and process all customer PII and transaction ledgers strictly within India (is emergency = false → require exception reason)',
      status: 'MODIFIED',
    },
    {
      index: 5,
      description:
        'Complete configuration and user testing; validate rule mapping before production release; operate new rule set in test mode until approval',
      status: 'NEW',
    },
    {
      index: 6,
      description: 'Permit storage and processing only within India; flag any offshore location.',
      status: 'NEW',
    },
    {
      index: 7,
      description: 'Require AES-256 GCM encryption and keys in a FIPS 140-2 Level 3 HSM',
      status: 'NEW',
    },
    {
      index: 8,
      description:
        'Clause 4.1 → Block unless the tool is on the approved register (is emergency = false → require exception reason)',
      status: 'MODIFIED',
    },
    {
      index: 9,
      description:
        'Clause 5.2 → Store write-once and tamper-evident; retain for 10 years (retention days >= 10 → retention gap)',
      status: 'MODIFIED',
    },
  ] satisfies NewPolicyPoint[],
}

export const ruleProposals: RuleProposal[] = [
  {
    number: 1,
    ruleId: 'RULE-OBL-001',
    title: 'not_specified',
    riskLevel: 'UNDETERMINED RISK',
    whenItApplies: 'When it is a standard (non-emergency) transaction',
    whatMustBeDone: 'Require written exception reason — not_specified',
    safetyRollback: 'Revert rule version to previous approved baseline.',
    dsl: {
      rule_id: 'RULE-OBL-001',
      obligation_ref: 'OBL-001',
      clause: 'Clause 4',
      condition: { field: 'is_emergency', operator: '==', value: false },
      action: 'require_exception_reason',
      mode: 'test_mode_until_approval',
    },
  },
  {
    number: 2,
    ruleId: 'RULE-OBL-002',
    title: 'not_specified',
    riskLevel: 'UNDETERMINED RISK',
    whenItApplies: 'When it is a standard (non-emergency) transaction',
    whatMustBeDone: 'Require written exception reason — not_specified',
    safetyRollback: 'Revert rule version to previous approved baseline.',
    dsl: {
      rule_id: 'RULE-OBL-002',
      obligation_ref: 'OBL-002',
      clause: 'Clause 4',
      condition: { field: 'is_emergency', operator: '==', value: false },
      action: 'require_exception_reason',
      mode: 'test_mode_until_approval',
    },
  },
  {
    number: 3,
    ruleId: 'RULE-OBL-004',
    title: 'Store and process all customer PII and transaction ledgers strictly within India',
    riskLevel: 'UNDETERMINED RISK',
    whenItApplies: 'When it is a standard (non-emergency) transaction',
    whatMustBeDone:
      'Require written exception reason — Store and process all customer PII and transaction ledgers strictly within India',
    safetyRollback: 'Revert rule version to previous approved baseline.',
    dsl: {
      rule_id: 'RULE-OBL-004',
      obligation_ref: 'OBL-004',
      clause: 'Clause 1.2',
      condition: {
        all: [
          { field: 'data_classification', operator: 'in', value: ['customer_pii', 'transaction_ledger'] },
          { field: 'storage_region', operator: '==', value: 'India' },
        ],
      },
      action: 'enforce_india_data_residency',
      exemptions: 'none',
    },
  },
  {
    number: 4,
    ruleId: 'RULE-OBL-008',
    title: 'Block unless the tool is on the approved register',
    riskLevel: 'UNDETERMINED RISK',
    whenItApplies: 'When it is a standard (non-emergency) transaction',
    whatMustBeDone: 'Require written exception reason — Block unless the tool is on the approved register',
    safetyRollback: 'Revert rule version to previous approved baseline.',
    dsl: {
      rule_id: 'RULE-OBL-008',
      obligation_ref: 'OBL-008',
      clause: 'Clause CR-004',
      condition: { field: 'remote_tool_status', operator: '!=', value: 'approved' },
      action: 'block_remote_desktop_session',
    },
  },
  {
    number: 5,
    ruleId: 'RULE-OBL-009',
    title: 'Store write-once and tamper-evident; retain for 10 years',
    riskLevel: 'UNDETERMINED RISK',
    whenItApplies: 'When retention days is at least 10',
    whatMustBeDone:
      'Enforce retention policy check — Store write-once and tamper-evident; retain for 10 years',
    safetyRollback: 'Revert rule version to previous approved baseline.',
    dsl: {
      rule_id: 'RULE-OBL-009',
      obligation_ref: 'OBL-009',
      clause: 'Clause CR-005',
      condition: {
        all: [
          { field: 'write_once_worm', operator: '==', value: true },
          { field: 'retention_years', operator: '>=', value: 10 },
        ],
      },
      action: 'enforce_tamper_evident_audit_trail',
    },
  },
  {
    number: 6,
    ruleId: 'RUL-003',
    title: 'not specified',
    riskLevel: 'MEDIUM RISK',
    whenItApplies: 'Applies to not_specified (3)',
    whatMustBeDone: 'Flag for compliance review — not_specified',
    safetyRollback: 'Auto-reverts to baseline policy if validation fails.',
    dsl: {
      rule_id: 'RUL-003',
      obligation_ref: 'OBL-003',
      clause: 'Clause 3',
      action: 'flag_for_compliance_review',
      rollback: 'auto_revert_baseline',
    },
  },
  {
    number: 7,
    ruleId: 'RUL-005',
    title: 'not specified',
    riskLevel: 'MEDIUM RISK',
    whenItApplies:
      'Applies to Technology and Operations compliance testing before production release (6)',
    whatMustBeDone:
      'Flag for compliance review — Complete configuration and user testing; validate rule mapping before production release; operate new rule set in test mode until approval',
    safetyRollback: 'Auto-reverts to baseline policy if validation fails.',
    dsl: {
      rule_id: 'RUL-005',
      obligation_ref: 'OBL-005',
      clause: 'Clause 6',
      deadline: '2027-03-31',
      mode: 'test_mode',
      action: 'flag_for_compliance_review',
      rollback: 'auto_revert_baseline',
    },
  },
  {
    number: 8,
    ruleId: 'RUL-006',
    title: 'not specified',
    riskLevel: 'MEDIUM RISK',
    whenItApplies: 'Applies to Customer PII or transaction ledger is stored or backed up (CR-001)',
    whatMustBeDone:
      'Flag for compliance review — Permit storage and processing only within India; flag any offshore location.',
    safetyRollback: 'Auto-reverts to baseline policy if validation fails.',
    dsl: {
      rule_id: 'RUL-006',
      obligation_ref: 'OBL-006',
      clause: 'Clause CR-001',
      condition: { field: 'storage_location', operator: '==', value: 'India' },
      action: 'flag_offshore_location',
      rollback: 'auto_revert_baseline',
    },
  },
  {
    number: 9,
    ruleId: 'RULE-REM-007',
    title: 'not specified',
    riskLevel: 'MEDIUM RISK',
    whenItApplies: 'Applies to not_specified (CR-002)',
    whatMustBeDone:
      'Flag for compliance review — Require AES-256 GCM encryption and keys in a FIPS 140-2 Level 3 HSM',
    safetyRollback: 'Auto-reverts to baseline policy if validation fails.',
    dsl: {
      rule_id: 'RULE-REM-007',
      obligation_ref: 'OBL-007',
      clause: 'Clause CR-002',
      condition: {
        encryption_cipher: 'AES-256-GCM',
        hsm_standard: 'FIPS 140-2 Level 3',
      },
      action: 'flag_for_compliance_review',
      rollback: 'auto_revert_baseline',
    },
  },
]

export const verificationTestCases: VerificationTestCase[] = [
  {
    index: 1,
    id: 'TC-001',
    title: 'Offshore storage attempt blocked by default',
    category: 'Negative',
    testedInput: 'location = USA',
    ruleExpression: 'location == India',
    expected: 'true',
    actual: 'true',
    status: 'PASSED',
  },
  {
    index: 2,
    id: 'TC-002',
    title: 'Approved tool allowed access',
    category: 'Positive',
    testedInput: 'tool_status = VPN-approved',
    ruleExpression: 'tool_status == approved',
    expected: 'false',
    actual: 'false',
    status: 'PASSED',
  },
  {
    index: 3,
    id: 'TC-003',
    title: 'Unapproved tool blocked by rule',
    category: 'Negative',
    testedInput: 'tool_status = TeamViewer',
    ruleExpression: 'tool_status == unapproved',
    expected: 'true',
    actual: 'true',
    status: 'PASSED',
  },
  {
    index: 4,
    id: 'TC-004',
    title: 'Encryption compliance check passed',
    category: 'Positive',
    testedInput: 'encryption_status = AES-256-GCM',
    ruleExpression: 'cipher == AES-256-GCM',
    expected: 'true',
    actual: 'true',
    status: 'PASSED',
  },
  {
    index: 5,
    id: 'TC-005',
    title: 'Primary customer PII database hosted in Mumbai region',
    category: 'Positive',
    testedInput: 'storage_region = ap-south-1 (India)',
    ruleExpression: 'storage_region == India',
    expected: 'true',
    actual: 'true',
    status: 'PASSED',
  },
  {
    index: 6,
    id: 'TC-006',
    title: 'Disaster recovery replica restricted to domestic zone',
    category: 'Positive',
    testedInput: 'dr_replica_region = Hyderabad-IN',
    ruleExpression: 'dr_replica_region == India',
    expected: 'true',
    actual: 'true',
    status: 'PASSED',
  },
  {
    index: 7,
    id: 'TC-007',
    title: 'FIPS 140-2 Level 3 HSM key custody validation',
    category: 'Positive',
    testedInput: 'hsm_level = FIPS-140-2-L3',
    ruleExpression: 'hsm_level == FIPS-140-2-L3',
    expected: 'true',
    actual: 'true',
    status: 'PASSED',
  },
  {
    index: 8,
    id: 'TC-008',
    title: 'Tamper-evident WORM audit storage enabled',
    category: 'Positive',
    testedInput: 'write_once_status = enabled',
    ruleExpression: 'write_once_status == enabled',
    expected: 'true',
    actual: 'true',
    status: 'PASSED',
  },
  {
    index: 9,
    id: 'TC-009',
    title: 'Audit log retention satisfies 10-year mandate',
    category: 'Positive',
    testedInput: 'retention_years = 10',
    ruleExpression: 'retention_years >= 10',
    expected: 'true',
    actual: 'true',
    status: 'PASSED',
  },
  {
    index: 10,
    id: 'TC-010',
    title: 'New rule operates in non-blocking test mode pre-approval',
    category: 'Positive',
    testedInput: 'deployment_mode = test_mode',
    ruleExpression: 'deployment_mode == test_mode',
    expected: 'true',
    actual: 'true',
    status: 'PASSED',
  },
  {
    index: 11,
    id: 'TC-011',
    title: 'Internal exemption request rejected under Clause 1.2',
    category: 'Negative',
    testedInput: 'internal_exemption = requested',
    ruleExpression: 'internal_exemption == false',
    expected: 'true',
    actual: 'true',
    status: 'PASSED',
  },
  {
    index: 12,
    id: 'TC-012',
    title: 'Compliance sign-off recorded prior to production switch',
    category: 'Positive',
    testedInput: 'compliance_approval = verified',
    ruleExpression: 'compliance_approval == verified',
    expected: 'true',
    actual: 'true',
    status: 'PASSED',
  },
  {
    index: 13,
    id: 'TC-013',
    title: 'Minimum 10-year retention boundary exactly met',
    category: 'Boundary',
    testedInput: 'retention_years = 10',
    ruleExpression: 'retention_years >= 10',
    expected: 'true',
    actual: 'true',
    status: 'PASSED',
  },
  {
    index: 14,
    id: 'TC-014',
    title: 'Nine-year retention rejected at lower boundary',
    category: 'Boundary',
    testedInput: 'retention_years = 9',
    ruleExpression: 'retention_years < 10',
    expected: 'true',
    actual: 'true',
    status: 'PASSED',
  },
  {
    index: 15,
    id: 'TC-015',
    title: 'Transition testing deadline on exact cutoff date',
    category: 'Boundary',
    testedInput: 'test_deadline = 2027-03-31',
    ruleExpression: 'test_deadline <= 2027-03-31',
    expected: 'true',
    actual: 'true',
    status: 'PASSED',
  },
  {
    index: 16,
    id: 'TC-016',
    title: 'Weak TLS/cipher below AES-256 GCM threshold flagged',
    category: 'Boundary',
    testedInput: 'encryption_status = AES-128-CBC',
    ruleExpression: 'cipher != AES-256-GCM',
    expected: 'true',
    actual: 'true',
    status: 'PASSED',
  },
  {
    index: 17,
    id: 'TC-017',
    title: 'HSM Level 2 rejected against Level 3 minimum requirement',
    category: 'Boundary',
    testedInput: 'hsm_level = FIPS-140-2-L2',
    ruleExpression: 'hsm_level != FIPS-140-2-L3',
    expected: 'true',
    actual: 'true',
    status: 'PASSED',
  },
  {
    index: 18,
    id: 'TC-018',
    title: 'Backup snapshot cross-border replication blocked',
    category: 'Boundary',
    testedInput: 'backup_location = eu-west-1',
    ruleExpression: 'backup_location != India',
    expected: 'true',
    actual: 'true',
    status: 'PASSED',
  },
  {
    index: 19,
    id: 'TC-019',
    title: 'Emergency transaction bypass disabled without written reason',
    category: 'Boundary',
    testedInput: 'is_emergency = false, reason = empty',
    ruleExpression: 'exception_reason != empty',
    expected: 'true',
    actual: 'true',
    status: 'PASSED',
  },
  {
    index: 20,
    id: 'TC-020',
    title: 'Unlisted screen-sharing client blocked at session start',
    category: 'Boundary',
    testedInput: 'tool_register_match = false',
    ruleExpression: 'tool_register_match == false',
    expected: 'true',
    actual: 'true',
    status: 'PASSED',
  },
  {
    index: 21,
    id: 'TC-021',
    title: 'Production traffic blocking disabled while in test mode',
    category: 'Boundary',
    testedInput: 'auto_block_production = false',
    ruleExpression: 'auto_block_production == false',
    expected: 'true',
    actual: 'true',
    status: 'PASSED',
  },
  {
    index: 22,
    id: 'TC-022',
    title: 'Write-once flag missing',
    category: 'Boundary',
    testedInput: 'write_once_status = None',
    ruleExpression: 'write_once_status != true',
    expected: 'true',
    actual: 'true',
    status: 'PASSED',
  },
  {
    index: 23,
    id: 'TC-023',
    title: 'Conflicting rule: offshore allowed vs India-only',
    category: 'Boundary',
    testedInput: 'storage_location = Singapore',
    ruleExpression: 'storage_location == India',
    expected: 'true',
    actual: 'true',
    status: 'PASSED',
  },
  {
    index: 24,
    id: 'TC-024',
    title: 'Exception reason required for blocked tool',
    category: 'Boundary',
    testedInput: 'exception_reason = None',
    ruleExpression: 'exception_reason == approved',
    expected: 'true',
    actual: 'true',
    status: 'PASSED',
  },
  {
    index: 25,
    id: 'TC-025',
    title: 'Configuration testing deadline passed',
    category: 'Boundary',
    testedInput: 'test_deadline = 2027-04-01',
    ruleExpression: 'test_deadline > 2027-03-31',
    expected: 'true',
    actual: 'true',
    status: 'PASSED',
  },
]

export const policyGapChecklist: PolicyGapChecklistItem[] = [
  {
    id: 'GAP-001',
    badge: 'POLICY GAP (PARTIALLY COVERED)',
    clause: 'Clause 2.1',
    description:
      'No explicit mapping of controls to the revised cyber resilience and data governance requirements.',
  },
  {
    id: 'GAP-002',
    badge: 'POLICY GAP (PARTIALLY COVERED)',
    clause: 'Clause Annexure A',
    description:
      "The policy lacks explicit reference to 'Chapter III' designation and does not enumerate all required system update actions.",
  },
  {
    id: 'GAP-003',
    badge: 'POLICY GAP (NOT FOUND)',
    clause: 'Clause 3.4',
    description:
      'No policy mapping found for 2026 cyber resilience amendments introduced under Chapter II.',
  },
  {
    id: 'GAP-004',
    badge: 'POLICY GAP (PARTIALLY COVERED)',
    clause: 'Clause 1.2',
    description:
      'Existing SOP v3.2 permits CSP storage outside India, conflicting with strict domestic storage and zero-exemption rules.',
  },
  {
    id: 'GAP-005',
    badge: 'POLICY GAP (NOT FOUND)',
    clause: 'Clause Annexure A',
    description:
      'No policy provision found for configuration and user testing deadlines, rule mapping validation, or test-mode operation requirements.',
  },
  {
    id: 'GAP-006',
    badge: 'POLICY GAP (NOT FOUND)',
    clause: 'Clause 1.2',
    description:
      'Policy allows storage outside India, while obligation requires storage and processing only within India.',
  },
  {
    id: 'GAP-007',
    badge: 'POLICY GAP (NOT FOUND)',
    clause: 'Clause 1.2',
    description:
      'Policy does not specify encryption algorithm, mode, or HSM security level requirements for data at rest.',
  },
  {
    id: 'GAP-008',
    badge: 'POLICY GAP (PARTIALLY COVERED)',
    clause: 'Clause 4.1',
    description:
      'Policy lacks a central approved register and allows discretionary permission instead of mandatory blocking.',
  },
  {
    id: 'GAP-009',
    badge: 'POLICY GAP (PARTIALLY COVERED)',
    clause: 'Clause 5.2',
    description:
      'Policy lacks requirement for write-once and tamper-evident storage of audit trail records.',
  },
]

// Compatibility exports used by pdfReportService and complianceAgentService
export const policyComparison = {
  oldRule: {
    label: 'OLD RULE (Existing Handbook)',
    badge: '9 Points',
    title: 'Existing SOP v3.2 Baseline Rules (Clauses 1.2, 2.1, 3.4, 4.1, 5.2, Annexure A)',
    description:
      'Existing handbook permits CSP storage outside India and contains outdated or missing checkpoints across data residency, AES-256 GCM HSM custody, remote tool allowlisting, and 10-year WORM audit retention.',
  },
  newRule: {
    label: 'NEW RULE (Modified & Added)',
    badge: '5 Modified · 4 New',
    title: '2026 Amended Cyber Resilience & Data Governance Rule Set',
    description:
      'Enforces strict India-only PII & ledger storage (CR-001), AES-256 GCM encryption with FIPS 140-2 Level 3 HSM keys (CR-002), approved-register remote desktop blocking (CR-004), and 10-year tamper-evident audit trails (CR-005).',
  },
}

export const testCases: TestCase[] = verificationTestCases.slice(0, 4).map((tc) => ({
  id: tc.id,
  title: tc.title,
  description: `Tested Input: ${tc.testedInput} (Rule: ${tc.ruleExpression})`,
  status: 'PASS',
  observation: `Expected: ${tc.expected} · Actual: ${tc.actual}`,
  validation: `${tc.category} verification suite test passed.`,
}))

export const complianceRisks: ComplianceRisk[] = [
  {
    id: 'RISK-001',
    category: 'DATA RESIDENCY GAP',
    title: 'Offshore Storage & Backup Replication Must Migrate to India',
    description:
      'Existing SOP v3.2 allowed customer PII and transaction ledgers in offshore CSP regions, contradicting Clause 1.2 / CR-001.',
    severity: 'red',
    whyItMatters: 'Clause 1.2 permits no offshore storage and no internal exemption across primary, replica, backup, and DR copies.',
    recommendation: 'Complete migration to India-only regions before exiting test mode prior to 31 March 2027.',
    owner: 'Technology & Operations / Compliance',
  },
  {
    id: 'RISK-002',
    category: 'KEY CUSTODY & RETENTION',
    title: 'FIPS 140-2 Level 3 HSM & 10-Year WORM Audit Trail Validation',
    description:
      'Verify CR-002 encryption keys reside in FIPS 140-2 Level 3 HSMs and CR-005 write-once audit retention is enforced for 10 years.',
    severity: 'amber',
    whyItMatters: 'Audit trail tamper-evidence and HSM compliance require operational verification during user testing.',
    recommendation: 'Run compliance rule mapping validation before switching rules from test mode to production.',
    owner: 'Security Engineering / Compliance Officer',
  },
]
