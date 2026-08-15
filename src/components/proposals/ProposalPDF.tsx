import {
  Document, Page, Text, View, StyleSheet, Font
} from "@react-pdf/renderer"

// ── Styles ──────────────────────────────────────────────────────
const styles = StyleSheet.create({
  page: { fontFamily: "Helvetica", fontSize: 10, color: "#1a1a1a", backgroundColor: "#ffffff", paddingHorizontal: 50, paddingVertical: 50 },

  // Cover
  coverPage:   { justifyContent: "center", alignItems: "flex-start" },
  coverBrand:  { fontSize: 28, fontFamily: "Helvetica-Bold", color: "#0a0a0a", marginBottom: 4 },
  coverSub:    { fontSize: 11, color: "#666", marginBottom: 60 },
  coverClient: { fontSize: 18, fontFamily: "Helvetica-Bold", marginBottom: 6 },
  coverProject: { fontSize: 13, color: "#555", marginBottom: 4 },
  coverType:   { fontSize: 10, color: "#888", marginBottom: 60 },
  coverDate:   { fontSize: 9, color: "#aaa" },

  // Section
  section:     { marginBottom: 32 },
  heading:     { fontSize: 14, fontFamily: "Helvetica-Bold", color: "#0a0a0a", marginBottom: 10, borderBottomWidth: 1, borderBottomColor: "#e5e5e5", paddingBottom: 6 },
  body:        { fontSize: 10, color: "#444", lineHeight: 1.7, marginBottom: 8 },

  // Approach phases
  phaseRow:    { flexDirection: "row", marginBottom: 8, alignItems: "flex-start" },
  phaseDot:    { width: 8, height: 8, borderRadius: 4, backgroundColor: "#1a56db", marginTop: 2, marginRight: 10 },
  phaseText:   { flex: 1 },
  phaseName:   { fontSize: 10, fontFamily: "Helvetica-Bold", marginBottom: 2 },
  phaseDesc:   { fontSize: 9, color: "#666", lineHeight: 1.6 },

  // Table
  table:       { marginTop: 8 },
  tableHeader: { flexDirection: "row", backgroundColor: "#f4f4f5", paddingVertical: 6, paddingHorizontal: 8, borderRadius: 3 },
  tableRow:    { flexDirection: "row", paddingVertical: 7, paddingHorizontal: 8, borderBottomWidth: 1, borderBottomColor: "#f0f0f0" },
  tableCell:   { flex: 1, fontSize: 9, color: "#444" },
  tableCellBold: { flex: 1, fontSize: 9, fontFamily: "Helvetica-Bold", color: "#1a1a1a" },
  tableAmt:    { width: 100, fontSize: 9, color: "#1a56db", fontFamily: "Helvetica-Bold", textAlign: "right" },

  // Footer
  footer:      { position: "absolute", bottom: 30, left: 50, right: 50, flexDirection: "row", justifyContent: "space-between" },
  footerText:  { fontSize: 8, color: "#aaa" },

  // Signature
  sigBlock:    { marginTop: 40, flexDirection: "row", gap: 40 },
  sigLine:     { borderTopWidth: 1, borderTopColor: "#ccc", paddingTop: 6, minWidth: 160 },
  sigLabel:    { fontSize: 8, color: "#888" },

  // Highlight box
  highlight:   { backgroundColor: "#f0f7ff", borderLeftWidth: 3, borderLeftColor: "#1a56db", padding: 10, marginBottom: 12, borderRadius: 2 },
  highlightText: { fontSize: 10, color: "#1a56db", fontFamily: "Helvetica-Bold" },

  totalRow:    { flexDirection: "row", justifyContent: "flex-end", marginTop: 8, paddingTop: 8, borderTopWidth: 1, borderTopColor: "#e5e5e5" },
  totalLabel:  { fontSize: 11, fontFamily: "Helvetica-Bold", color: "#1a1a1a", marginRight: 12 },
  totalAmt:    { fontSize: 13, fontFamily: "Helvetica-Bold", color: "#1a56db" },
})

interface Props {
  projectName:   string
  clientName:    string
  contactPerson: string | null
  location:      string | null
  serviceType:   string
  stages:        { name: string }[]
  invoices:      { milestone: string; amount: number }[]
  startDate:     string | null
  endDate:       string | null
  quotedPrice:   number
  generatedAt:   string
}

const INR = (n: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n)

const APPROACH_PHASES = [
  { name: "Mindful Discovery", desc: "Deep-dive stakeholder workshops, brand archaeology, competitor analysis, and audience mapping." },
  { name: "Strategic Framing", desc: "Defining the creative direction, brand positioning, and project scope with measurable objectives." },
  { name: "Creative Development", desc: "Iterative design/development with structured review cycles and stakeholder sign-off gates." },
  { name: "Karma Delivery", desc: "Polished final deliverables, handover documentation, and a 2-week post-delivery support window." },
]

const TERMS = `Payment Terms: 40% advance to commence, 30% at mid-delivery, 30% on final delivery.
Revision Policy: Up to 3 rounds of revisions included. Additional revisions billed at applicable rates.
IP Transfer: Full intellectual property transfers to client upon receipt of final payment.
Confidentiality: Both parties agree to maintain confidentiality of shared information.
Force Majeure: deMONK will communicate proactively in case of unforeseen delays.`

export function ProposalPDF({
  projectName, clientName, contactPerson, location, serviceType,
  stages, invoices, startDate, endDate, quotedPrice, generatedAt,
}: Props) {
  const dateStr = new Date(generatedAt).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })
  const startStr = startDate ? new Date(startDate).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : null
  const endStr   = endDate   ? new Date(endDate).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })   : null

  return (
    <Document title={`Proposal — ${projectName}`} author="deMONK Studio">
      {/* ── COVER PAGE ── */}
      <Page size="A4" style={[styles.page, styles.coverPage]}>
        <Text style={styles.coverBrand}>deMONK STUDIO</Text>
        <Text style={styles.coverSub}>Pune, Maharashtra · Creative & Strategy Studio</Text>

        <Text style={{ fontSize: 10, color: "#aaa", marginBottom: 12 }}>PROPOSAL FOR</Text>
        <Text style={styles.coverClient}>{clientName}</Text>
        {contactPerson && <Text style={styles.coverProject}>{contactPerson}</Text>}
        {location      && <Text style={styles.coverType}>{location}</Text>}

        <Text style={{ fontSize: 16, fontFamily: "Helvetica-Bold", color: "#1a56db", marginBottom: 8, marginTop: 20 }}>{projectName}</Text>
        <Text style={styles.coverType}>{serviceType}</Text>

        <Text style={styles.coverDate}>Prepared: {dateStr}</Text>
        <View style={styles.footer}>
          <Text style={styles.footerText}>Confidential · For {clientName} only</Text>
          <Text style={styles.footerText}>deMONK Studio · Pune</Text>
        </View>
      </Page>

      {/* ── PAGE 2: ABOUT + APPROACH ── */}
      <Page size="A4" style={styles.page}>
        <View style={styles.section}>
          <Text style={styles.heading}>About deMONK Studio</Text>
          <Text style={styles.body}>
            deMONK is a full-service creative studio based in Pune, specialising in brand identity, digital design, and integrated creative solutions. We partner with founders, enterprises, and growth-stage businesses to build brands that think, feel, and perform.
          </Text>
          <Text style={styles.body}>
            Our philosophy is grounded in mindfulness — we believe the best creative work emerges from deep understanding, strategic rigour, and intentional craft. Every project we take on is guided by our Karma Delivery framework: deliver what we promise, when we promise it.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.heading}>Our Approach</Text>
          {APPROACH_PHASES.map((phase) => (
            <View key={phase.name} style={styles.phaseRow}>
              <View style={styles.phaseDot} />
              <View style={styles.phaseText}>
                <Text style={styles.phaseName}>{phase.name}</Text>
                <Text style={styles.phaseDesc}>{phase.desc}</Text>
              </View>
            </View>
          ))}
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>deMONK Studio · {projectName}</Text>
          <Text style={styles.footerText}>Confidential</Text>
        </View>
      </Page>

      {/* ── PAGE 3: SCOPE OF WORK ── */}
      <Page size="A4" style={styles.page}>
        <View style={styles.section}>
          <Text style={styles.heading}>Scope of Work</Text>
          <Text style={styles.body}>The following deliverables are included in this engagement. Scope is structured in phases, ensuring progressive handovers and clear milestone gates.</Text>

          <View style={styles.table}>
            <View style={styles.tableHeader}>
              <Text style={[styles.tableCellBold, { color: "#666" }]}>Phase / Stage</Text>
              <Text style={[styles.tableCellBold, { color: "#666", textAlign: "right" }]}>Included</Text>
            </View>
            {stages.map((s, i) => (
              <View key={i} style={styles.tableRow}>
                <Text style={styles.tableCell}>{s.name}</Text>
                <Text style={[styles.tableCell, { textAlign: "right", color: "#22c55e" }]}>✓</Text>
              </View>
            ))}
          </View>

          <View style={[styles.highlight, { marginTop: 16 }]}>
            <Text style={styles.highlightText}>Exclusions</Text>
            <Text style={[styles.body, { color: "#444", marginBottom: 0, marginTop: 4 }]}>
              Any work outside the stages listed above is considered out of scope and will be quoted separately before commencement.
            </Text>
          </View>
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>deMONK Studio · {projectName}</Text>
          <Text style={styles.footerText}>Confidential</Text>
        </View>
      </Page>

      {/* ── PAGE 4: TIMELINE + INVESTMENT ── */}
      <Page size="A4" style={styles.page}>
        {(startStr || endStr) && (
          <View style={styles.section}>
            <Text style={styles.heading}>Project Timeline</Text>
            <View style={[styles.table]}>
              {startStr && (
                <View style={styles.tableRow}>
                  <Text style={styles.tableCellBold}>Project Commencement</Text>
                  <Text style={styles.tableAmt}>{startStr}</Text>
                </View>
              )}
              {endStr && (
                <View style={styles.tableRow}>
                  <Text style={styles.tableCellBold}>Estimated Completion</Text>
                  <Text style={styles.tableAmt}>{endStr}</Text>
                </View>
              )}
            </View>
            <Text style={[styles.body, { marginTop: 8, color: "#666" }]}>
              Timeline is subject to timely receipt of client inputs, approvals, and content at each milestone gate.
            </Text>
          </View>
        )}

        <View style={styles.section}>
          <Text style={styles.heading}>Investment</Text>
          <Text style={[styles.body, { marginBottom: 12 }]}>The following payment schedule applies to this engagement. All amounts are inclusive of applicable taxes.</Text>

          <View style={styles.table}>
            <View style={styles.tableHeader}>
              <Text style={[styles.tableCellBold, { color: "#666" }]}>Milestone</Text>
              <Text style={[styles.tableCellBold, { color: "#666", textAlign: "right" }]}>Amount</Text>
            </View>
            {invoices.length > 0
              ? invoices.map((inv, i) => (
                  <View key={i} style={styles.tableRow}>
                    <Text style={styles.tableCell}>{inv.milestone}</Text>
                    <Text style={styles.tableAmt}>{INR(inv.amount)}</Text>
                  </View>
                ))
              : (
                <View style={styles.tableRow}>
                  <Text style={styles.tableCell}>Total Investment</Text>
                  <Text style={styles.tableAmt}>{INR(quotedPrice)}</Text>
                </View>
              )
            }
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Total Investment</Text>
              <Text style={styles.totalAmt}>{INR(quotedPrice)}</Text>
            </View>
          </View>
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>deMONK Studio · {projectName}</Text>
          <Text style={styles.footerText}>Confidential</Text>
        </View>
      </Page>

      {/* ── PAGE 5: TERMS + SIGNATURE ── */}
      <Page size="A4" style={styles.page}>
        <View style={styles.section}>
          <Text style={styles.heading}>Terms & Conditions</Text>
          <Text style={styles.body}>{TERMS}</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.heading}>Acceptance</Text>
          <Text style={[styles.body, { marginBottom: 24 }]}>
            By signing below, {clientName} agrees to the scope, timeline, investment, and terms outlined in this proposal and authorises deMONK Studio to commence work upon receipt of the advance payment.
          </Text>

          <View style={styles.sigBlock}>
            <View>
              <View style={styles.sigLine} />
              <Text style={styles.sigLabel}>Authorised Signatory — {clientName}</Text>
              <Text style={[styles.sigLabel, { marginTop: 4 }]}>Name: _______________________</Text>
              <Text style={[styles.sigLabel, { marginTop: 4 }]}>Date: ________________________</Text>
            </View>
            <View>
              <View style={styles.sigLine} />
              <Text style={styles.sigLabel}>For deMONK Studio</Text>
              <Text style={[styles.sigLabel, { marginTop: 4 }]}>Date: {dateStr}</Text>
            </View>
          </View>
        </View>

        <View style={[styles.highlight, { marginTop: 32 }]}>
          <Text style={styles.highlightText}>Thank you for considering deMONK Studio.</Text>
          <Text style={[styles.body, { marginBottom: 0, marginTop: 4, color: "#555" }]}>
            We look forward to creating something meaningful together.
          </Text>
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>deMONK Studio · Pune · hello@demonk.studio</Text>
          <Text style={styles.footerText}>Page 5 of 5</Text>
        </View>
      </Page>
    </Document>
  )
}
