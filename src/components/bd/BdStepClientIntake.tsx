"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Building2, User, Phone, Mail, DollarSign, Target, Sparkles, ArrowRight, ShieldAlert } from "lucide-react"
import { DealRecord, ServiceLine, LeadStatus } from "@/lib/deals_store"

interface Props {
  deal: DealRecord
  clients: Array<{ id: string; name: string; contact_person?: string; email?: string; phone?: string }>
  onUpdate: (updated: Partial<DealRecord>) => void
  onNext: () => void
}

export function BdStepClientIntake({ deal, clients, onUpdate, onNext }: Props) {
  const [selectedClientId, setSelectedClientId] = useState(deal.client_id || "")
  const [title, setTitle] = useState(deal.title)
  const [clientName, setClientName] = useState(deal.client_name || "")
  const [contactPerson, setContactPerson] = useState(deal.contact_person || "")
  const [email, setEmail] = useState(deal.email || "")
  const [phone, setPhone] = useState(deal.phone || "")
  const [serviceType, setServiceType] = useState<ServiceLine>(deal.service_type || "WEBSITE_DESIGN")
  const [targetValue, setTargetValue] = useState(deal.target_value || 350000)
  const [leadStatus, setLeadStatus] = useState<LeadStatus>(deal.lead_status || "HOT")
  const [icpScore, setIcpScore] = useState(deal.icp_score || 90)

  const handleClientSelect = (cId: string) => {
    setSelectedClientId(cId)
    const found = clients.find(c => c.id === cId)
    if (found) {
      setClientName(found.name)
      if (found.contact_person) setContactPerson(found.contact_person)
      if (found.email) setEmail(found.email)
      if (found.phone) setPhone(found.phone)
      if (!title || title.startsWith("New Deal")) {
        setTitle(`${found.name} — ${serviceType.replace(/_/g, " ")} Suite`)
      }
    }
  }

  const handleSaveAndContinue = () => {
    onUpdate({
      title: title || `${clientName || "Client"} — ${serviceType.replace(/_/g, " ")}`,
      client_id: selectedClientId || null,
      client_name: clientName,
      contact_person: contactPerson,
      email,
      phone,
      service_type: serviceType,
      target_value: Number(targetValue),
      lead_status: leadStatus,
      icp_score: Number(icpScore),
      deal_stage: "BRIEFING",
    })
    onNext()
  }

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-slate-900 border border-slate-700/80 shadow-md">
        <div>
          <div className="flex items-center gap-2">
            <span className="h-6 w-6 rounded-full bg-primary/20 text-primary flex items-center justify-center font-bold text-xs">1</span>
            <h2 className="text-lg font-bold text-foreground">Lead Ingestion &amp; Client CRM Qualification</h2>
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            Capture prospect contact details, determine service discipline fit, and score ICP target value.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge className={leadStatus === "HOT" ? "bg-red-500/20 text-red-400 border-red-500/40" : leadStatus === "WARM" ? "bg-amber-500/20 text-amber-400 border-amber-500/40" : "bg-blue-500/20 text-blue-400 border-blue-500/40"}>
            {leadStatus} LEAD
          </Badge>
          <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/40">
            ICP FIT: {icpScore}/100
          </Badge>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Left 2 Cols: Client Profile & Deal Info */}
        <div className="md:col-span-2 space-y-4">
          <Card className="border-slate-800 bg-slate-900/60 shadow-lg">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold flex items-center gap-2 text-foreground">
                <Building2 className="h-4 w-4 text-primary" /> Client Dossier
              </CardTitle>
              <CardDescription>Select an existing studio client or register a new prospect</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="clientSelect">Existing Client Lookup</Label>
                  <select
                    id="clientSelect"
                    value={selectedClientId}
                    onChange={e => handleClientSelect(e.target.value)}
                    className="w-full h-9 rounded-lg border border-input bg-background/90 px-3 text-xs shadow-sm focus:ring-1 focus:ring-primary"
                  >
                    <option value="">-- Create New Prospect / Account --</option>
                    {clients.map(c => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="clientName">Company / Brand Name *</Label>
                  <Input
                    id="clientName"
                    value={clientName}
                    onChange={e => setClientName(e.target.value)}
                    placeholder="e.g. Moksha Organics"
                    className="h-9 text-xs"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="dealTitle">Deal &amp; Opportunity Title *</Label>
                <Input
                  id="dealTitle"
                  value={title}
                  onChange={e => setTitle(e.target.value)}
                  placeholder="e.g. Moksha Organics — Premium Skincare Packaging Suite"
                  className="h-9 text-xs font-medium"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="contactPerson">Key Decision Maker</Label>
                  <Input
                    id="contactPerson"
                    value={contactPerson}
                    onChange={e => setContactPerson(e.target.value)}
                    placeholder="e.g. Ananya Deshmukh"
                    className="h-9 text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="email">Email Address</Label>
                  <Input
                    id="email"
                    type="email"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    placeholder="ananya@client.com"
                    className="h-9 text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="phone">Phone / WhatsApp</Label>
                  <Input
                    id="phone"
                    value={phone}
                    onChange={e => setPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="h-9 text-xs"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Service Line & Target Value */}
          <Card className="border-slate-800 bg-slate-900/60 shadow-lg">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold flex items-center gap-2 text-foreground">
                <Target className="h-4 w-4 text-primary" /> Service Discipline &amp; Target Budget
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="serviceType">Service Line Discipline</Label>
                  <select
                    id="serviceType"
                    value={serviceType}
                    onChange={e => setServiceType(e.target.value as ServiceLine)}
                    className="w-full h-9 rounded-lg border border-input bg-background/90 px-3 text-xs shadow-sm focus:ring-1 focus:ring-primary"
                  >
                    <option value="WEBSITE_DESIGN">Digital Web &amp; Responsive UI/UX</option>
                    <option value="BRAND_IDENTITY">Brand Identity &amp; Packaging Design</option>
                    <option value="INDUSTRIAL_DESIGN">Industrial Design &amp; 3D Hardware CAD</option>
                    <option value="WEB_APP">Full-Stack Web Application</option>
                    <option value="COLLATERALS">Marketing Collaterals &amp; Brand Deck</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="targetValue">Target Contract Value (INR ₹)</Label>
                  <Input
                    id="targetValue"
                    type="number"
                    value={targetValue}
                    onChange={e => setTargetValue(Number(e.target.value))}
                    className="h-9 text-xs font-mono font-bold text-amber-400"
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Col: Qualification Scoring Widget */}
        <div className="space-y-4">
          <Card className="border-slate-800 bg-slate-900/80 shadow-lg">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold flex items-center gap-2 text-foreground">
                <Sparkles className="h-4 w-4 text-amber-400" /> ICP Fit &amp; Lead Qualification
              </CardTitle>
              <CardDescription>Studio qualification scoring</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <div className="flex justify-between text-xs font-medium">
                  <span>ICP Fit Score</span>
                  <span className="font-mono text-primary font-bold">{icpScore}%</span>
                </div>
                <input
                  type="range"
                  min="50"
                  max="100"
                  value={icpScore}
                  onChange={e => setIcpScore(Number(e.target.value))}
                  className="w-full accent-primary h-1.5 bg-slate-700 rounded-lg cursor-pointer"
                />
              </div>

              <div className="space-y-2">
                <Label className="text-xs">Lead Urgency &amp; Temperature</Label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(["HOT", "WARM", "COLD"] as LeadStatus[]).map(status => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setLeadStatus(status)}
                      className={`py-1.5 text-xs font-bold rounded-lg border transition-all ${
                        leadStatus === status
                          ? status === "HOT"
                            ? "bg-red-500/20 text-red-400 border-red-500"
                            : status === "WARM"
                            ? "bg-amber-500/20 text-amber-400 border-amber-500"
                            : "bg-blue-500/20 text-blue-400 border-blue-500"
                          : "bg-slate-800 text-muted-foreground border-transparent hover:bg-slate-700"
                      }`}
                    >
                      {status}
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-3 bg-slate-800/80 rounded-xl border border-slate-700/80 text-xs space-y-1">
                <p className="font-semibold text-foreground flex items-center gap-1.5">
                  <ShieldAlert className="h-3.5 w-3.5 text-emerald-400" /> Qualification Guard:
                </p>
                <p className="text-muted-foreground text-[11px] leading-relaxed">
                  Budget of ₹{Number(targetValue).toLocaleString("en-IN")} clears the deMONK minimum discipline threshold. Ready to synthesize the discovery brief.
                </p>
              </div>

              <Button
                onClick={handleSaveAndContinue}
                className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-semibold flex items-center justify-center gap-2 shadow-md mt-2"
              >
                Continue to Discovery Brief <ArrowRight className="h-4 w-4" />
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
