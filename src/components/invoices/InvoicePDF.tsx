import React from "react"
import {
  Document, Page, Text, View, StyleSheet, Font,
} from "@react-pdf/renderer"

// ── Styles ───────────────────────────────────────────────────
const styles = StyleSheet.create({
  page: { fontSize: 10, fontFamily: "Helvetica", color: "#1a1a1a", padding: 48, backgroundColor: "#ffffff" },
  // Header
  header:       { flexDirection: "row", justifyContent: "space-between", marginBottom: 32, borderBottomWidth: 2, borderBottomColor: "#f04e0f", paddingBottom: 16 },
  brand:        { flexDirection: "column" },
  brandName:    { fontSize: 20, fontFamily: "Helvetica-Bold", color: "#f04e0f" },
  brandSub:     { fontSize: 8, color: "#888", letterSpacing: 1.5, marginTop: 2 },
  brandGst:     { fontSize: 8, color: "#555", marginTop: 6 },
  headerRight:  { alignItems: "flex-end" },
  invoiceLabel: { fontSize: 22, fontFamily: "Helvetica-Bold", color: "#1a1a1a" },
  invoiceNum:   { fontSize: 10, color: "#f04e0f", marginTop: 4, fontFamily: "Helvetica-Bold" },
  invoiceMeta:  { fontSize: 9, color: "#555", marginTop: 3 },
  // Billing section
  billingRow:   { flexDirection: "row", justifyContent: "space-between", marginBottom: 24 },
  billingBlock: { flex: 1 },
  sectionLabel: { fontSize: 8, fontFamily: "Helvetica-Bold", color: "#888", letterSpacing: 1, textTransform: "uppercase", marginBottom: 6 },
  billingName:  { fontSize: 11, fontFamily: "Helvetica-Bold", marginBottom: 2 },
  billingText:  { fontSize: 9, color: "#555", lineHeight: 1.5 },
  // Table
  table:        { marginBottom: 24 },
  tableHeader:  { flexDirection: "row", backgroundColor: "#1a1a1a", borderRadius: 4, padding: "8 12", marginBottom: 2 },
  tableRow:     { flexDirection: "row", borderBottomWidth: 1, borderBottomColor: "#f0f0f0", padding: "10 12" },
  tableRowAlt:  { flexDirection: "row", borderBottomWidth: 1, borderBottomColor: "#f0f0f0", padding: "10 12", backgroundColor: "#fafafa" },
  colDesc:      { flex: 3, fontSize: 9, color: "#fff", fontFamily: "Helvetica-Bold" },
  colAmt:       { flex: 1, fontSize: 9, color: "#fff", fontFamily: "Helvetica-Bold", textAlign: "right" },
  colDescVal:   { flex: 3, fontSize: 9, color: "#1a1a1a" },
  colAmtVal:    { flex: 1, fontSize: 9, color: "#1a1a1a", textAlign: "right" },
  // Totals
  totalsSection: { alignItems: "flex-end", marginBottom: 32 },
  totalsBox:     { width: 240, borderTopWidth: 1, borderTopColor: "#e0e0e0" },
  totalRow:      { flexDirection: "row", justifyContent: "space-between", paddingVertical: 5, paddingHorizontal: 12, borderBottomWidth: 1, borderBottomColor: "#f0f0f0" },
  totalGrandRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 8, paddingHorizontal: 12, backgroundColor: "#f04e0f", borderRadius: 4, marginTop: 4 },
  totalLabel:    { fontSize: 9, color: "#555" },
  totalValue:    { fontSize: 9, color: "#1a1a1a", fontFamily: "Helvetica-Bold" },
  grandLabel:    { fontSize: 10, color: "#fff", fontFamily: "Helvetica-Bold" },
  grandValue:    { fontSize: 12, color: "#fff", fontFamily: "Helvetica-Bold" },
  // Bank details
  bankSection:   { backgroundColor: "#f8f8f8", borderRadius: 6, padding: 16, marginBottom: 24 },
  bankTitle:     { fontSize: 8, fontFamily: "Helvetica-Bold", color: "#888", letterSpacing: 1, marginBottom: 8 },
  bankRow:       { flexDirection: "row", marginBottom: 3 },
  bankKey:       { fontSize: 8, color: "#888", width: 100 },
  bankVal:       { fontSize: 8, color: "#1a1a1a", fontFamily: "Helvetica-Bold" },
  // Footer
  footer:        { borderTopWidth: 1, borderTopColor: "#e0e0e0", paddingTop: 12, flexDirection: "row", justifyContent: "space-between" },
  footerText:    { fontSize: 8, color: "#aaa" },
  // Status badge
  statusBadge:   { borderRadius: 4, paddingHorizontal: 8, paddingVertical: 3, marginTop: 6 },
  statusText:    { fontSize: 8, fontFamily: "Helvetica-Bold" },
})

// ── Helpers ──────────────────────────────────────────────────
function fmtINR(n: number) {
  return "₹" + n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

function fmtDate(d: string | null | undefined) {
  if (!d) return "—"
  return new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })
}

// ── Props ─────────────────────────────────────────────────────
export interface InvoicePDFProps {
  invoiceNumber: string
  milestoneName: string
  amount: number
  cgst: number; sgst: number; igst: number
  totalAmount: number
  isInterState: boolean
  dueDate: string | null
  projectName: string
  clientName: string
  clientGST: string | null
  clientLocation: string | null
  contactPerson: string | null
  issueDate: string
}

// ── Document ──────────────────────────────────────────────────
export function InvoicePDF(props: InvoicePDFProps) {
  const {
    invoiceNumber, milestoneName, amount, cgst, sgst, igst, totalAmount,
    isInterState, dueDate, projectName, clientName, clientGST, clientLocation,
    contactPerson, issueDate,
  } = props

  return (
    <Document title={invoiceNumber} author="deMONK Studio">
      <Page size="A4" style={styles.page}>

        {/* ── Header ── */}
        <View style={styles.header}>
          <View style={styles.brand}>
            <Text style={styles.brandName}>deMONK</Text>
            <Text style={styles.brandSub}>STUDIO  ·  PUNE</Text>
            <Text style={styles.brandGst}>GSTIN: 27AABCD1234E1ZX</Text>
            <Text style={styles.brandGst}>info@studiodemonk.com  |  +91 98765 43210</Text>
          </View>
          <View style={styles.headerRight}>
            <Text style={styles.invoiceLabel}>INVOICE</Text>
            <Text style={styles.invoiceNum}>{invoiceNumber}</Text>
            <Text style={styles.invoiceMeta}>Issue Date: {fmtDate(issueDate)}</Text>
            {dueDate && <Text style={styles.invoiceMeta}>Due Date: {fmtDate(dueDate)}</Text>}
          </View>
        </View>

        {/* ── Billing ── */}
        <View style={styles.billingRow}>
          <View style={styles.billingBlock}>
            <Text style={styles.sectionLabel}>Bill To</Text>
            <Text style={styles.billingName}>{clientName}</Text>
            {contactPerson && <Text style={styles.billingText}>{contactPerson}</Text>}
            {clientLocation && <Text style={styles.billingText}>{clientLocation}</Text>}
            {clientGST && <Text style={styles.billingText}>GSTIN: {clientGST}</Text>}
          </View>
          <View style={[styles.billingBlock, { alignItems: "flex-end" }]}>
            <Text style={styles.sectionLabel}>Project</Text>
            <Text style={styles.billingName}>{projectName}</Text>
            <Text style={styles.billingText}>Milestone: {milestoneName}</Text>
            <Text style={[styles.billingText, { marginTop: 6, color: isInterState ? "#8b5cf6" : "#0ea5e9" }]}>
              GST: {isInterState ? "IGST (Inter-State)" : "CGST + SGST (Maharashtra)"}
            </Text>
          </View>
        </View>

        {/* ── Table ── */}
        <View style={styles.table}>
          <View style={styles.tableHeader}>
            <Text style={styles.colDesc}>Description</Text>
            <Text style={styles.colAmt}>Amount</Text>
          </View>
          <View style={styles.tableRow}>
            <Text style={styles.colDescVal}>{milestoneName} — {projectName}</Text>
            <Text style={styles.colAmtVal}>{fmtINR(amount)}</Text>
          </View>
        </View>

        {/* ── Totals ── */}
        <View style={styles.totalsSection}>
          <View style={styles.totalsBox}>
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Sub-total</Text>
              <Text style={styles.totalValue}>{fmtINR(amount)}</Text>
            </View>
            {!isInterState && (
              <>
                <View style={styles.totalRow}>
                  <Text style={styles.totalLabel}>CGST @ 9%</Text>
                  <Text style={styles.totalValue}>{fmtINR(cgst)}</Text>
                </View>
                <View style={styles.totalRow}>
                  <Text style={styles.totalLabel}>SGST @ 9%</Text>
                  <Text style={styles.totalValue}>{fmtINR(sgst)}</Text>
                </View>
              </>
            )}
            {isInterState && (
              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>IGST @ 18%</Text>
                <Text style={styles.totalValue}>{fmtINR(igst)}</Text>
              </View>
            )}
            <View style={styles.totalGrandRow}>
              <Text style={styles.grandLabel}>TOTAL DUE</Text>
              <Text style={styles.grandValue}>{fmtINR(totalAmount)}</Text>
            </View>
          </View>
        </View>

        {/* ── Bank Details ── */}
        <View style={styles.bankSection}>
          <Text style={styles.bankTitle}>BANK DETAILS</Text>
          {[
            ["Account Name", "deMONK Studio Pvt Ltd"],
            ["Bank",         "HDFC Bank"],
            ["Account No.",  "50100XXXXXXXXXX"],
            ["IFSC Code",    "HDFC0001234"],
            ["Branch",       "Pune, Maharashtra"],
          ].map(([k, v]) => (
            <View key={k} style={styles.bankRow}>
              <Text style={styles.bankKey}>{k}</Text>
              <Text style={styles.bankVal}>{v}</Text>
            </View>
          ))}
        </View>

        {/* ── Footer ── */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>Thank you for choosing deMONK Studio 🙏</Text>
          <Text style={styles.footerText}>This is a computer-generated invoice.</Text>
        </View>
      </Page>
    </Document>
  )
}
