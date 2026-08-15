import React from "react"
import { Document, Page, Text, View, StyleSheet } from "@react-pdf/renderer"
import { formatINR } from "@/lib/pricing"

const s = StyleSheet.create({
  page:      { fontSize: 10, fontFamily: "Helvetica", color: "#1a1a1a", padding: 48, backgroundColor: "#fff" },
  header:    { flexDirection: "row", justifyContent: "space-between", marginBottom: 28, borderBottomWidth: 2, borderBottomColor: "#f04e0f", paddingBottom: 14 },
  brand:     { flexDirection: "column" },
  brandName: { fontSize: 18, fontFamily: "Helvetica-Bold", color: "#f04e0f" },
  brandSub:  { fontSize: 8, color: "#888", letterSpacing: 1.5, marginTop: 2 },
  hRight:    { alignItems: "flex-end" },
  hTitle:    { fontSize: 18, fontFamily: "Helvetica-Bold" },
  hSub:      { fontSize: 9, color: "#888", marginTop: 2 },
  hDate:     { fontSize: 8, color: "#aaa", marginTop: 4 },
  section:   { marginBottom: 18 },
  sLabel:    { fontSize: 8, fontFamily: "Helvetica-Bold", letterSpacing: 1, color: "#888", textTransform: "uppercase", marginBottom: 8, borderBottomWidth: 1, borderBottomColor: "#f0f0f0", paddingBottom: 4 },
  row:       { flexDirection: "row", marginBottom: 5 },
  key:       { width: 130, fontSize: 9, color: "#888" },
  val:       { flex: 1, fontSize: 9, color: "#1a1a1a", fontFamily: "Helvetica-Bold" },
  longVal:   { flex: 1, fontSize: 9, color: "#1a1a1a", lineHeight: 1.5 },
  badge:     { borderRadius: 3, paddingHorizontal: 6, paddingVertical: 2, alignSelf: "flex-start" },
  badgeText: { fontSize: 8, fontFamily: "Helvetica-Bold" },
  footer:    { borderTopWidth: 1, borderTopColor: "#e0e0e0", paddingTop: 10, marginTop: 20, flexDirection: "row", justifyContent: "space-between" },
  footerText: { fontSize: 8, color: "#aaa" },
  pricebox:  { backgroundColor: "#fff8f5", borderRadius: 6, padding: 12, borderWidth: 1, borderColor: "#f04e0f" },
  priceAmt:  { fontSize: 20, fontFamily: "Helvetica-Bold", color: "#f04e0f" },
  priceLabel:{ fontSize: 8, color: "#888", marginBottom: 4 },
})

function Row({ k, v, long }: { k: string; v: string; long?: boolean }) {
  if (!v) return null
  return (
    <View style={s.row}>
      <Text style={s.key}>{k}</Text>
      <Text style={long ? s.longVal : s.val}>{v}</Text>
    </View>
  )
}

function fmtDate(d: string) { return d ? new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "—" }

export interface BriefPDFProps {
  projectName: string; serviceType: string; quotedPrice: number
  clientName: string; contactPerson: string | null; email: string | null; phone: string | null; location: string | null
  clientReq: any; scope: any; timeline: any; notes: any
  leadStatus: string; createdAt: string
}

export function BriefPDF(props: BriefPDFProps) {
  const { projectName, serviceType, quotedPrice, clientName, contactPerson, email, phone, location, clientReq, scope, timeline, notes, leadStatus, createdAt } = props

  const leadColor = leadStatus === "HOT" ? "#f97316" : leadStatus === "WARM" ? "#eab308" : leadStatus === "COLD" ? "#3b82f6" : "#9ca3af"

  return (
    <Document title={`Brief — ${projectName}`} author="deMONK Studio">
      <Page size="A4" style={s.page}>

        {/* Header */}
        <View style={s.header}>
          <View style={s.brand}>
            <Text style={s.brandName}>deMONK</Text>
            <Text style={s.brandSub}>STUDIO  ·  PUNE</Text>
          </View>
          <View style={s.hRight}>
            <Text style={s.hTitle}>PROJECT BRIEF</Text>
            <Text style={s.hSub}>{projectName}</Text>
            <Text style={s.hDate}>Created: {fmtDate(createdAt)}</Text>
            <View style={[s.badge, { backgroundColor: leadColor + "20", marginTop: 6 }]}>
              <Text style={[s.badgeText, { color: leadColor }]}>{leadStatus}</Text>
            </View>
          </View>
        </View>

        {/* Client */}
        <View style={s.section}>
          <Text style={s.sLabel}>Client Details</Text>
          <Row k="Client" v={clientName} />
          {contactPerson && <Row k="Contact" v={contactPerson} />}
          {email && <Row k="Email" v={email} />}
          {phone && <Row k="Phone" v={phone} />}
          {location && <Row k="Location" v={location} />}
        </View>

        {/* Project */}
        <View style={s.section}>
          <Text style={s.sLabel}>Project Details</Text>
          <Row k="Service Type" v={String(serviceType).replace(/_/g, " ")} />
          <View style={[s.row, { marginTop: 8 }]}>
            <View style={s.pricebox}>
              <Text style={s.priceLabel}>QUOTED PRICE</Text>
              <Text style={s.priceAmt}>{formatINR(quotedPrice)}</Text>
            </View>
          </View>
        </View>

        {/* Requirements */}
        {(clientReq?.brand_background || clientReq?.target_audience) && (
          <View style={s.section}>
            <Text style={s.sLabel}>Client Requirements</Text>
            {clientReq.brand_background   && <Row k="Brand Background"  v={clientReq.brand_background}   long />}
            {clientReq.target_audience    && <Row k="Target Audience"   v={clientReq.target_audience}    long />}
            {clientReq.core_message       && <Row k="Core Message"      v={clientReq.core_message}       long />}
            {clientReq.reference_links    && <Row k="References"        v={clientReq.reference_links} />}
          </View>
        )}

        {/* Scope */}
        {scope?.deliverables && (
          <View style={s.section}>
            <Text style={s.sLabel}>Scope of Work</Text>
            <Row k="Deliverables"    v={scope.deliverables}    long />
            {scope.exclusions        && <Row k="Exclusions"      v={scope.exclusions}       long />}
            {scope.revision_rounds   && <Row k="Revision Rounds" v={scope.revision_rounds} />}
            {scope.file_formats      && <Row k="File Formats"    v={scope.file_formats} />}
          </View>
        )}

        {/* Timeline */}
        {(timeline?.kickoff_date || timeline?.final_due) && (
          <View style={s.section}>
            <Text style={s.sLabel}>Timeline</Text>
            {timeline.kickoff_date && <Row k="Kickoff"           v={fmtDate(timeline.kickoff_date)} />}
            {timeline.concept_due  && <Row k="Concept Due"       v={fmtDate(timeline.concept_due)} />}
            {timeline.design_due   && <Row k="Design Due"        v={fmtDate(timeline.design_due)} />}
            {timeline.final_due    && <Row k="Final Delivery"    v={fmtDate(timeline.final_due)} />}
            {timeline.milestones   && <Row k="Milestone Notes"   v={timeline.milestones}   long />}
          </View>
        )}

        {/* Footer */}
        <View style={s.footer}>
          <Text style={s.footerText}>deMONK Studio, Pune · INTERNAL DOCUMENT</Text>
          <Text style={s.footerText}>Generated: {fmtDate(new Date().toISOString())}</Text>
        </View>
      </Page>
    </Document>
  )
}
