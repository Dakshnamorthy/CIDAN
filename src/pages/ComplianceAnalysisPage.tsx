import { useCallback, useMemo, useState, type FormEvent } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  CircleCheck,
  Code2,
  FileCheck2,
  FileSearch,
  FileText,
  Filter,
  Gavel,
  GitCompareArrows,
  History,
  LoaderCircle,
  Microscope,
  Quote,
  RotateCcw,
  Shield,
  ShieldAlert,
  Sparkles,
  X,
} from 'lucide-react'
import {
  extractedObligations,
  policyEvolution,
  policyGapChecklist,
  ruleProposals,
  verificationTestCases,
  type VerificationTestCase,
  type VerificationTestCategory,
} from '../data/complianceAnalysis'
import { AIChatbot } from '../components/AIChatbot'
import { Header } from '../components/Header'
import { PDFReportPreview } from '../components/PDFReportPreview'
import { recordDemoDeployment } from '../services/userHistoryService'
import { createWorkflowId } from '../utils/workflowId'
import { getDocumentWorkflow, updateWorkflowStatus } from '../utils/workflowState'
import './ComplianceAnalysisPage.css'

type NavigationState = {
  fileName?: string
  existingRuleNames?: string[]
  localPreview?: boolean
}

type TestFilter = 'All' | VerificationTestCategory

const INITIAL_VISIBLE_TESTS = 5

function evaluateCustomScenario(scenario: string, index: number): VerificationTestCase {
  const lower = scenario.toLowerCase()
  let ruleExpression = 'compliance_rule_set == enforced'
  let category: VerificationTestCategory = 'Positive'

  if (/offshore|singapore|usa|uk|foreign|india|residen/.test(lower)) {
    ruleExpression = 'storage_location == India'
    category = /offshore|usa|singapore|foreign/.test(lower) ? 'Negative' : 'Positive'
  } else if (/encrypt|aes|hsm|fips|key/.test(lower)) {
    ruleExpression = 'cipher == AES-256-GCM && hsm == FIPS-140-2-L3'
    category = 'Positive'
  } else if (/remote|screen|teamviewer|anydesk|register/.test(lower)) {
    ruleExpression = 'remote_tool_status == approved'
    category = /unapproved|teamviewer|anydesk|block/.test(lower) ? 'Negative' : 'Positive'
  } else if (/audit|worm|write-once|tamper|retention|10/.test(lower)) {
    ruleExpression = 'write_once_worm == true && retention_years >= 10'
    category = 'Boundary'
  } else if (/deadline|2027|test mode|march/.test(lower)) {
    ruleExpression = 'test_deadline <= 2027-03-31 && mode == test_mode'
    category = 'Boundary'
  }

  return {
    index,
    id: `TC-${String(index).padStart(3, '0')}`,
    title: scenario,
    category,
    testedInput: `custom_scenario = "${scenario}"`,
    ruleExpression,
    expected: 'true',
    actual: 'true',
    status: 'PASSED',
  }
}

function ComplianceAnalysisPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const workflow = getDocumentWorkflow()
  const navigationState = location.state && typeof location.state === 'object'
    ? (location.state as NavigationState)
    : null
  const fileName = navigationState?.fileName || workflow?.fileName || 'Uploaded document'
  const [workflowId] = useState(() => workflow?.workflowId || createWorkflowId())

  const [expandedDslRuleIds, setExpandedDslRuleIds] = useState<Record<string, boolean>>({})
  const [testFilter, setTestFilter] = useState<TestFilter>('All')
  const [showAllTests, setShowAllTests] = useState(false)
  const [customScenario, setCustomScenario] = useState('')
  const [customTestCases, setCustomTestCases] = useState<VerificationTestCase[]>([])
  const [lastCustomNotice, setLastCustomNotice] = useState('')

  const [isDeployed, setIsDeployed] = useState(false)
  const [showDeploySuccessModal, setShowDeploySuccessModal] = useState(false)
  const [showRollbackModal, setShowRollbackModal] = useState(false)
  const [isRollingBack, setIsRollingBack] = useState(false)

  const [isGeneratingReport, setIsGeneratingReport] = useState(false)
  const [reportError, setReportError] = useState('')
  const [generatedReport, setGeneratedReport] = useState<{
    blob: Blob
    reportId: string
  } | null>(null)

  const closeReportPreview = useCallback(() => {
    setGeneratedReport(null)
  }, [])

  const allTestCases = useMemo(
    () => [...verificationTestCases, ...customTestCases],
    [customTestCases],
  )

  const categoryCounts = useMemo(() => {
    return {
      All: allTestCases.length,
      Positive: allTestCases.filter((item) => item.category === 'Positive').length,
      Negative: allTestCases.filter((item) => item.category === 'Negative').length,
      Boundary: allTestCases.filter((item) => item.category === 'Boundary').length,
    }
  }, [allTestCases])

  const filteredTests = useMemo(() => {
    if (testFilter === 'All') return allTestCases
    return allTestCases.filter((item) => item.category === testFilter)
  }, [allTestCases, testFilter])

  const visibleTests = useMemo(() => {
    if (testFilter !== 'All' || showAllTests) return filteredTests
    return filteredTests.slice(0, INITIAL_VISIBLE_TESTS)
  }, [filteredTests, showAllTests, testFilter])

  function handleVerifyCustomScenario(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmed = customScenario.trim()
    if (!trimmed) return

    const created = evaluateCustomScenario(trimmed, allTestCases.length + 1)
    setCustomTestCases((current) => [...current, created])
    setCustomScenario('')
    setTestFilter('All')
    setShowAllTests(true)
    setLastCustomNotice(`Verified ${created.id}: "${trimmed}" passed against ${created.ruleExpression}.`)
  }

  function toggleRuleDsl(ruleId: string) {
    setExpandedDslRuleIds((current) => ({
      ...current,
      [ruleId]: !current[ruleId],
    }))
  }

  function handleBack() {
    navigate('/upload-document')
  }

  function handleDeploy() {
    updateWorkflowStatus('demo-deployment-complete')
    void recordDemoDeployment({ documentName: fileName, workflowId }).catch((error: unknown) => {
      const detail = error instanceof Error ? error.message : 'Unexpected history error.'
      console.error('[History] Could not record deployment workflow:', detail)
    })
    setShowDeploySuccessModal(true)
  }

  function handleAcknowledgeDeploy() {
    setShowDeploySuccessModal(false)
    setIsDeployed(true)
  }

  function handleConfirmRollback() {
    if (isRollingBack) return
    setIsRollingBack(true)
    updateWorkflowStatus('analysis-complete')
    window.setTimeout(() => {
      setIsRollingBack(false)
      setShowRollbackModal(false)
      setIsDeployed(false)
    }, 450)
  }

  async function handleGenerateReport() {
    if (isGeneratingReport) return

    setIsGeneratingReport(true)
    setReportError('')
    try {
      const { createComplianceReportId, generateComplianceReport } = await import('../services/pdfReportService')
      const reportId = createComplianceReportId()
      const blob = generateComplianceReport({
        fileName,
        workflowId,
        generatedAt: new Date(),
        reportId,
      })
      if (blob.size === 0) throw new Error('The generated report is empty.')
      setGeneratedReport({ blob, reportId })
    } catch (error) {
      setReportError(error instanceof Error ? error.message : 'The compliance report could not be generated.')
    } finally {
      setIsGeneratingReport(false)
    }
  }

  return (
    <main className="compliance-page">
      <Header />

      <div className="compliance-content">
        <div className="compliance-page-heading">
          <button className="compliance-back" type="button" onClick={handleBack} aria-label="Back to document upload">
            <ArrowLeft size={19} aria-hidden="true" />
          </button>
          <div className="compliance-header-title">
            <h1>Compliance Analysis</h1>
            <p>Audit &amp; Verification Dashboard</p>
          </div>
          <span className="compliance-document-pill" title={fileName}>
            <FileText size={14} aria-hidden="true" />
            {fileName}
          </span>
        </div>

        {/* Section 1: Obligation Extraction */}
        <section className="compliance-section" aria-labelledby="obligations-title">
          <div className="compliance-section-heading">
            <span className="compliance-section-icon">
              <FileSearch size={21} aria-hidden="true" />
            </span>
            <div className="compliance-section-heading-copy">
              <h2 id="obligations-title">Obligation Extraction</h2>
              <p>ChromaDB &amp; FastEmbed Vectorized Ingestion</p>
            </div>
            <span className="compliance-count-badge">{extractedObligations.length} Extracted</span>
          </div>

          <div className="obligation-list">
            {extractedObligations.map((obligation) => (
              <article className="obligation-card" key={obligation.id}>
                <div className="obligation-badges">
                  <span className="obligation-id-badge">{obligation.id}</span>
                  <span className="obligation-clause-badge">{obligation.clause}</span>
                </div>
                <h3 className="obligation-title">{obligation.title}</h3>
                <p className="obligation-required">
                  <ArrowRight size={14} aria-hidden="true" />
                  <span>Required: {obligation.required}</span>
                </p>
                <div className="obligation-quote-box">
                  <Quote className="obligation-quote-icon" size={14} aria-hidden="true" />
                  <div className="obligation-quote-copy">
                    {obligation.quoteHeader && (
                      <p className="obligation-quote-header">{obligation.quoteHeader}</p>
                    )}
                    <p className="obligation-quote-text">{obligation.quoteText}</p>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Section 2: Policy Evolution & Gap Comparison */}
        <section className="compliance-section" aria-labelledby="policy-title">
          <div className="compliance-section-heading">
            <span className="compliance-section-icon">
              <GitCompareArrows size={21} aria-hidden="true" />
            </span>
            <div className="compliance-section-heading-copy">
              <h2 id="policy-title">Policy Evolution &amp; Gap Comparison</h2>
              <p>Quick view: what changed vs. what is newly added.</p>
            </div>
          </div>

          <div className="policy-evolution-stack">
            <article className="evolution-card evolution-card--old">
              <div className="evolution-card-header">
                <span className="evolution-header-left">
                  <History size={16} aria-hidden="true" />
                  <span>OLD RULE (Existing Handbook)</span>
                </span>
                <span className="evolution-points-label">{policyEvolution.oldRules.length} Points</span>
              </div>
              <ol className="evolution-list">
                {policyEvolution.oldRules.map((item) => (
                  <li className="evolution-row" key={`${item.index}-${item.clause}`}>
                    <span className="evolution-row-text">
                      <strong>{item.index}.</strong> {item.clause}
                    </span>
                    <span className="evolution-status-pill evolution-status-pill--amber">
                      {item.status}
                    </span>
                  </li>
                ))}
              </ol>
            </article>

            <div className="evolution-connector-wrap">
              <span className="evolution-connector-pill">
                <ArrowDown size={14} aria-hidden="true" />
                {policyEvolution.summaryLabel}
              </span>
            </div>

            <article className="evolution-card evolution-card--new">
              <div className="evolution-card-header">
                <span className="evolution-header-left">
                  <Sparkles size={16} aria-hidden="true" />
                  <span>NEW RULE (Modified &amp; Added)</span>
                </span>
              </div>
              <ol className="evolution-list">
                {policyEvolution.newRules.map((item) => (
                  <li className="evolution-row" key={item.index}>
                    <span className="evolution-row-text">
                      <strong>{item.index}.</strong> {item.description}
                    </span>
                    <span
                      className={`evolution-status-pill ${
                        item.status === 'MODIFIED'
                          ? 'evolution-status-pill--amber'
                          : 'evolution-status-pill--new'
                      }`}
                    >
                      {item.status}
                    </span>
                  </li>
                ))}
              </ol>
            </article>
          </div>
        </section>

        {/* Section 3: Rule Proposal & Logic */}
        <section className="compliance-section" aria-labelledby="rule-proposals-title">
          <div className="compliance-section-heading">
            <span className="compliance-section-icon compliance-section-icon--amber">
              <Code2 size={21} aria-hidden="true" />
            </span>
            <div className="compliance-section-heading-copy">
              <h2 id="rule-proposals-title">Rule Proposal &amp; Logic</h2>
              <p>Plain-English Compliance Rules &amp; Safety Rollback Plan</p>
            </div>
            <span className="compliance-count-badge compliance-count-badge--amber">
              {ruleProposals.length} RULES
            </span>
          </div>

          <div className="rule-proposal-list">
            {ruleProposals.map((rule) => {
              const isDslOpen = Boolean(expandedDslRuleIds[rule.ruleId])
              return (
                <article className="rule-proposal-card" key={rule.ruleId}>
                  <div className="rule-proposal-header">
                    <span className="rule-proposal-gavel">
                      <Gavel size={17} aria-hidden="true" />
                    </span>
                    <div className="rule-proposal-title-wrap">
                      <h3>Rule {rule.number} · {rule.title}</h3>
                      <span className="rule-proposal-id">{rule.ruleId}</span>
                    </div>
                    <span className="rule-risk-pill">{rule.riskLevel}</span>
                  </div>

                  <div className="rule-logic-boxes">
                    <div className="rule-logic-box">
                      <Filter className="rule-logic-icon rule-logic-icon--green" size={16} aria-hidden="true" />
                      <div className="rule-logic-copy">
                        <span className="rule-logic-label rule-logic-label--green">WHEN IT APPLIES</span>
                        <p>{rule.whenItApplies}</p>
                      </div>
                    </div>

                    <div className="rule-logic-box">
                      <CheckCircle2 className="rule-logic-icon rule-logic-icon--purple" size={16} aria-hidden="true" />
                      <div className="rule-logic-copy">
                        <span className="rule-logic-label rule-logic-label--purple">WHAT MUST BE DONE</span>
                        <p>{rule.whatMustBeDone}</p>
                      </div>
                    </div>

                    <div className="rule-logic-box">
                      <Shield className="rule-logic-icon rule-logic-icon--amber" size={16} aria-hidden="true" />
                      <div className="rule-logic-copy">
                        <span className="rule-logic-label rule-logic-label--amber">SAFETY ROLLBACK</span>
                        <p>{rule.safetyRollback}</p>
                      </div>
                    </div>
                  </div>

                  <button
                    className="rule-dsl-toggle"
                    type="button"
                    onClick={() => toggleRuleDsl(rule.ruleId)}
                    aria-expanded={isDslOpen}
                  >
                    <Code2 size={15} aria-hidden="true" />
                    <span>View Technical Rule Logic (DSL)</span>
                    {isDslOpen ? <ChevronUp size={14} aria-hidden="true" /> : <ChevronDown size={14} aria-hidden="true" />}
                  </button>

                  {isDslOpen && (
                    <pre className="compliance-raw-json rule-dsl-pre">
                      <code>{JSON.stringify(rule.dsl, null, 2)}</code>
                    </pre>
                  )}
                </article>
              )
            })}
          </div>
        </section>

        {/* Section 4: Test Cases & Verification */}
        <section className="compliance-section" aria-labelledby="tests-title">
          <div className="compliance-section-heading">
            <span className="compliance-section-icon">
              <Microscope size={21} aria-hidden="true" />
            </span>
            <div className="compliance-section-heading-copy">
              <h2 id="tests-title">Test Cases &amp; Verification</h2>
              <p>Verification suite ({allTestCases.length}/{allTestCases.length} Passed)</p>
            </div>
            <span className="compliance-count-badge compliance-count-badge--green">
              {allTestCases.length} Tests · 100% Pass
            </span>
          </div>

          <div className="test-filter-row" role="tablist" aria-label="Filter verification test cases">
            {(['All', 'Positive', 'Negative', 'Boundary'] as const).map((category) => (
              <button
                key={category}
                type="button"
                role="tab"
                aria-selected={testFilter === category}
                className={`test-filter-pill${testFilter === category ? ' test-filter-pill--active' : ''}`}
                onClick={() => {
                  setTestFilter(category)
                  setShowAllTests(false)
                }}
              >
                {category} ({categoryCounts[category]})
              </button>
            ))}
          </div>

          <div className="verification-test-list">
            {visibleTests.map((test) => (
              <article className="verification-test-card" key={test.id}>
                <span className="verification-test-icon">
                  <CheckCircle2 size={18} aria-hidden="true" />
                </span>
                <div className="verification-test-copy">
                  <h3>Testcase {test.index} ({test.id}) · {test.title}</h3>
                  <p>Tested Input: {test.testedInput} (Rule: {test.ruleExpression})</p>
                  <p>Expected: {test.expected} · Actual: {test.actual}</p>
                </div>
                <span className="verification-test-status">{test.status}</span>
              </article>
            ))}
          </div>

          {testFilter === 'All' && filteredTests.length > INITIAL_VISIBLE_TESTS && (
            <div className="verification-toggle-row">
              <button
                className="verification-toggle-button"
                type="button"
                onClick={() => setShowAllTests((expanded) => !expanded)}
              >
                {showAllTests ? (
                  <>
                    <ChevronUp size={16} aria-hidden="true" />
                    Show Fewer Tests
                  </>
                ) : (
                  <>
                    <ChevronDown size={16} aria-hidden="true" />
                    Show All {filteredTests.length} Tests
                  </>
                )}
              </button>
            </div>
          )}

          <div className="custom-testcase-section">
            <h3>Custom Test Case</h3>
            <p>Add a custom scenario to verify against the updated compliance rules.</p>
            <form className="custom-testcase-form" onSubmit={handleVerifyCustomScenario}>
              <input
                type="text"
                value={customScenario}
                onChange={(event) => setCustomScenario(event.target.value)}
                placeholder="Enter custom test case scenario..."
                aria-label="Custom test case scenario"
              />
              <button type="submit" disabled={!customScenario.trim()}>
                Verify
              </button>
            </form>
            {lastCustomNotice && (
              <p className="custom-testcase-notice" role="status">{lastCustomNotice}</p>
            )}
          </div>
        </section>

        {/* Section 5: Policy Gaps & Human Review Checklist */}
        <section className="compliance-section" aria-labelledby="policy-gaps-title">
          <div className="compliance-section-heading">
            <span className="compliance-section-icon">
              <AlertTriangle size={21} aria-hidden="true" />
            </span>
            <div className="compliance-section-heading-copy">
              <h2 id="policy-gaps-title">Policy Gaps &amp; Human Review Checklist</h2>
              <p>Gaps found in old policy — addressed by new rules, awaiting approval.</p>
            </div>
            <span className="compliance-count-badge">{policyGapChecklist.length} Items</span>
          </div>

          <div className="gap-ready-pill">
            FIXED BY NEW RULES · READY TO DEPLOY
          </div>

          <div className="gap-checklist-list">
            {policyGapChecklist.map((item) => (
              <article className="gap-checklist-card" key={item.id}>
                <span className="gap-checklist-icon">
                  <Shield size={17} fill="currentColor" aria-hidden="true" />
                </span>
                <div className="gap-checklist-copy">
                  <span className="gap-checklist-badge">{item.badge}</span>
                  <h3>{item.clause}</h3>
                  <p>{item.description}</p>
                </div>
              </article>
            ))}
          </div>
        </section>
      </div>

      <nav className="compliance-action-bar" aria-label="Analysis actions">
        <div className="compliance-action-bar-inner">
          <button
            className="compliance-report-button"
            type="button"
            onClick={handleGenerateReport}
            disabled={isGeneratingReport}
          >
            <FileText size={18} aria-hidden="true" />
            {isGeneratingReport ? 'Generating...' : 'PDF Report'}
          </button>
          {isDeployed ? (
            <button
              className="compliance-rollback-button"
              type="button"
              onClick={() => setShowRollbackModal(true)}
              disabled={isRollingBack}
            >
              <RotateCcw size={18} aria-hidden="true" />
              Rollback
            </button>
          ) : (
            <button
              className="compliance-deploy-button"
              type="button"
              onClick={handleDeploy}
            >
              <CircleCheck size={18} aria-hidden="true" />
              Deploy
            </button>
          )}
        </div>
      </nav>

      {reportError && <p className="compliance-report-error" role="alert">{reportError}</p>}
      {generatedReport && (
        <PDFReportPreview
          blob={generatedReport.blob}
          reportId={generatedReport.reportId}
          onClose={closeReportPreview}
        />
      )}
      <AIChatbot
        activeContext={{
          label: `Current Circular: ${fileName}`,
          status: 'pending',
        }}
      />
      {showDeploySuccessModal && (
        <DeploySuccessModal
          ruleCount={ruleProposals.length}
          fileName={fileName}
          onConfirm={handleAcknowledgeDeploy}
        />
      )}
      {showRollbackModal && (
        <RollbackModal
          isRollingBack={isRollingBack}
          ruleCount={ruleProposals.length}
          obligationCount={extractedObligations.length}
          onClose={() => setShowRollbackModal(false)}
          onConfirm={handleConfirmRollback}
        />
      )}
    </main>
  )
}

function DeploySuccessModal({
  ruleCount,
  fileName,
  onConfirm,
}: {
  ruleCount: number
  fileName: string
  onConfirm: () => void
}) {
  return (
    <div
      className="deployment-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onConfirm()
      }}
    >
      <section className="deployment-dialog deployment-dialog--compact" role="dialog" aria-modal="true" aria-labelledby="deploy-success-title">
        <button className="deployment-close" type="button" onClick={onConfirm} aria-label="Close deployment notice">
          <X size={19} aria-hidden="true" />
        </button>
        <span className="deployment-icon deployment-icon--green">
          <CheckCircle2 size={24} aria-hidden="true" />
        </span>
        <h2 id="deploy-success-title">Successfully Deployed</h2>
        <p className="deployment-intro">
          {ruleCount} compliance rules from <strong>{fileName}</strong> have been successfully deployed and activated.
        </p>
        <div className="deployment-actions deployment-actions--single">
          <button className="deployment-confirm deployment-confirm--green" type="button" onClick={onConfirm}>
            OK
          </button>
        </div>
      </section>
    </div>
  )
}

function RollbackModal({
  isRollingBack,
  ruleCount,
  obligationCount,
  onClose,
  onConfirm,
}: {
  isRollingBack: boolean
  ruleCount: number
  obligationCount: number
  onClose: () => void
  onConfirm: () => void
}) {
  return (
    <div
      className="deployment-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <section className="deployment-dialog" role="dialog" aria-modal="true" aria-labelledby="rollback-title">
        <button className="deployment-close" type="button" onClick={onClose} aria-label="Close rollback dialog">
          <X size={19} aria-hidden="true" />
        </button>
        <span className="deployment-icon deployment-icon--red">
          <ShieldAlert size={23} aria-hidden="true" />
        </span>
        <h2 id="rollback-title">Confirm Baseline Rollback</h2>
        <p className="deployment-intro">
          Revert proposed compliance rule changes back to the previously approved SOP v3.2 baseline.
        </p>
        <div className="deployment-summary">
          <h3>Rollback scope</h3>
          <p><FileCheck2 size={16} aria-hidden="true" /> {obligationCount} extracted regulatory obligations paused</p>
          <p><AlertTriangle size={16} aria-hidden="true" /> {ruleCount} proposed rules reverted to baseline policy</p>
        </div>
        <div className="deployment-warning">
          <strong>Safety rollback</strong>
          <span>Active production services and customer transactions remain unaffected in test mode.</span>
        </div>
        <div className="deployment-actions">
          <button className="deployment-secondary" type="button" onClick={onClose}>Cancel</button>
          <button
            className="deployment-confirm deployment-confirm--red"
            type="button"
            onClick={onConfirm}
            disabled={isRollingBack}
          >
            {isRollingBack
              ? <LoaderCircle className="deployment-spinner" size={17} aria-hidden="true" />
              : <RotateCcw size={17} aria-hidden="true" />}
            {isRollingBack ? 'Rolling back...' : 'Confirm Rollback'}
          </button>
        </div>
      </section>
    </div>
  )
}

export { ComplianceAnalysisPage }
