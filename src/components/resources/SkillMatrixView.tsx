"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import {
  DEFAULT_SKILL_TAXONOMY,
  DEFAULT_CONTRACTORS,
  ContractorProfile,
  SkillCategory,
} from "@/lib/resources_store"
import {
  Sparkles,
  Search,
  Star,
  ExternalLink,
  CheckCircle2,
  Clock,
  DollarSign,
  UserCheck,
  Briefcase,
  X,
  Loader2,
} from "lucide-react"
import { formatINR } from "@/lib/pricing"

interface SkillMatrixViewProps {
  members?: any[]
  projects?: any[]
}

export function SkillMatrixView({ members = [], projects = [] }: SkillMatrixViewProps) {
  const [skillTaxonomy, setSkillTaxonomy] = useState<SkillCategory[]>(DEFAULT_SKILL_TAXONOMY)
  const [contractors, setContractors] = useState<ContractorProfile[]>(DEFAULT_CONTRACTORS)
  const [searchQuery, setSearchQuery] = useState("")
  const [activeCategory, setActiveCategory] = useState<string>("ALL")
  const [bookingContractor, setBookingContractor] = useState<ContractorProfile | null>(null)
  const [selectedProjectId, setSelectedProjectId] = useState<string>(() => {
    return projects[0]?.name || "Studio Project Delivery"
  })
  const [isBooking, setIsBooking] = useState(false)
  const [bookedSuccess, setBookedSuccess] = useState<string | null>(null)

  const filteredContractors = contractors.filter(cnt => {
    const matchSearch =
      cnt.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      cnt.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      cnt.skills.some(s => s.toLowerCase().includes(searchQuery.toLowerCase()))
    return matchSearch
  })

  const handleBookContractor = async () => {
    if (!bookingContractor) return
    setIsBooking(true)

    try {
      const res = await fetch("/api/resources/contractors", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contractorId: bookingContractor.id,
          projectId: selectedProjectId,
        }),
      })

      if (res.ok) {
        setContractors(prev =>
          prev.map(c =>
            c.id === bookingContractor.id
              ? { ...c, availability: "BOOKED", bookedProjectId: selectedProjectId }
              : c
          )
        )
        setBookedSuccess(bookingContractor.name)
        setBookingContractor(null)
        setTimeout(() => setBookedSuccess(null), 3000)
      }
    } catch (err) {
      console.error("Failed to book contractor:", err)
    } finally {
      setIsBooking(false)
    }
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Top Banner */}
      <div className="p-5 rounded-2xl bg-slate-900 border border-slate-700/80 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-bold text-foreground flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-primary" /> Studio Skill Matrix &amp; Contractor Booking
          </h2>
          <p className="text-xs text-muted-foreground mt-1">
            Searchable discipline skill taxonomy, 1-5 star team capabilities, and 1-click specialist contractor booking.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge className="bg-primary/20 text-primary border-primary/30 text-xs px-3 py-1 font-mono">
            {contractors.length} VETTED SPECIALISTS
          </Badge>
        </div>
      </div>

      {bookedSuccess && (
        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold flex items-center gap-2 animate-scale-in">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          Successfully booked {bookedSuccess} for {selectedProjectId}! Project stage allocation is active.
        </div>
      )}

      {/* 1. DISCIPLINE SKILL TAXONOMY */}
      <Card className="border-slate-800 bg-slate-900/70 shadow-lg">
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold flex items-center gap-2 text-foreground">
            <Briefcase className="h-4 w-4 text-emerald-400" /> Studio Skill Taxonomy &amp; Competencies
          </CardTitle>
          <CardDescription>Multi-disciplinary core capabilities across Digital, Brand &amp; Physical Engineering</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {skillTaxonomy.map(cat => (
              <div key={cat.category} className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 space-y-3">
                <Badge variant="outline" className="text-[10px] text-primary border-primary/30">
                  {cat.label}
                </Badge>
                <div className="space-y-2">
                  {cat.skills.map(sk => (
                    <div key={sk.id} className="space-y-0.5">
                      <p className="text-xs font-bold text-foreground">{sk.name}</p>
                      <p className="text-[10px] text-muted-foreground line-clamp-2">{sk.description}</p>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* 2. VETTED CONTRACTOR DIRECTORY */}
      <Card className="border-slate-800 bg-slate-900/80 shadow-lg">
        <CardHeader className="pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <CardTitle className="text-sm font-semibold flex items-center gap-2 text-foreground">
              <UserCheck className="h-4 w-4 text-primary" /> Specialist Freelancer &amp; Contractor Network ({filteredContractors.length})
            </CardTitle>
            <CardDescription>Vetted on-demand design talent available for 1-click project staging</CardDescription>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              placeholder="Search skill (e.g. Three.js / CAD)..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="pl-9 h-8 text-xs bg-slate-950 border-slate-800"
            />
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredContractors.map(cnt => {
              const isAvailable = cnt.availability === "AVAILABLE_NOW"
              return (
                <div
                  key={cnt.id}
                  className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 hover:border-slate-700 transition-all flex flex-col justify-between space-y-3"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="text-xs font-bold text-foreground">{cnt.name}</h4>
                          <span className="flex items-center gap-0.5 text-[10px] font-mono text-amber-400 font-bold">
                            <Star className="h-3 w-3 fill-amber-400 text-amber-400" /> {cnt.rating}
                          </span>
                        </div>
                        <p className="text-[11px] text-muted-foreground">{cnt.title}</p>
                        <span className="text-[10px] text-muted-foreground">{cnt.location}</span>
                      </div>

                      <Badge
                        className={
                          isAvailable
                            ? "bg-emerald-500/20 text-emerald-400 border-emerald-500/30 text-[10px]"
                            : "bg-slate-800 text-muted-foreground text-[10px]"
                        }
                      >
                        {isAvailable ? "Available Now" : `Booked (${cnt.bookedProjectId || "Active"})`}
                      </Badge>
                    </div>

                    {/* Skill Tags */}
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {cnt.skills.map((sk, idx) => (
                        <span
                          key={idx}
                          className="px-2 py-0.5 rounded-md bg-slate-900 border border-slate-800 text-[10px] text-slate-300 font-medium"
                        >
                          {sk}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Rates & Booking Action */}
                  <div className="pt-3 border-t border-slate-800 flex items-center justify-between">
                    <div>
                      <span className="text-xs font-mono font-bold text-primary">{formatINR(cnt.hourlyRateINR)}/hr</span>
                      <span className="text-[10px] text-muted-foreground ml-1 font-mono">(${cnt.hourlyRateUSD}/hr)</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <a
                        href={cnt.portfolioUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-muted-foreground hover:text-foreground"
                        title="View Portfolio"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                      <Button
                        size="sm"
                        disabled={!isAvailable}
                        onClick={() => {
                          setSelectedProjectId(projects[0]?.name || "Studio Project Delivery")
                          setBookingContractor(cnt)
                        }}
                        className="h-7 text-[10px] font-semibold bg-primary hover:bg-primary/90 text-primary-foreground"
                      >
                        Book for Project
                      </Button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </CardContent>
      </Card>

      {/* ── BOOK CONTRACTOR MODAL ── */}
      {bookingContractor && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
          <div className="bg-slate-900 border border-slate-700/90 shadow-2xl rounded-2xl w-full max-w-md overflow-hidden animate-scale-in">
            <div className="p-4 border-b border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                <Briefcase className="h-4 w-4 text-primary" /> Book Specialist Contractor
              </h3>
              <button
                type="button"
                onClick={() => setBookingContractor(null)}
                className="p-1 rounded-lg hover:bg-slate-800 text-muted-foreground hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-4 space-y-3 text-xs">
              <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 space-y-1">
                <div className="flex justify-between font-bold text-foreground">
                  <span>{bookingContractor.name}</span>
                  <span className="text-primary font-mono">{formatINR(bookingContractor.hourlyRateINR)}/hr</span>
                </div>
                <p className="text-[11px] text-muted-foreground">{bookingContractor.title}</p>
              </div>

              <div className="space-y-1">
                <Label className="text-[11px]">Select Active Project *</Label>
                <select
                  value={selectedProjectId}
                  onChange={e => setSelectedProjectId(e.target.value)}
                  className="w-full h-9 rounded-lg border border-slate-700 bg-slate-950 px-2.5 text-xs shadow-sm"
                >
                  {projects.length > 0 ? (
                    projects.map(p => (
                      <option key={p.id} value={p.name}>
                        {p.name} ({p.service_type || "PROJECT"})
                      </option>
                    ))
                  ) : (
                    <>
                      <option value="Moksha Web Platform">Moksha Web Platform (UI/UX)</option>
                      <option value="Apex Hardware CMF">Apex Hardware CMF (CAD &amp; Prototyping)</option>
                      <option value="Komorebi Brand Identity">Komorebi Brand Identity (Branding)</option>
                    </>
                  )}
                </select>
              </div>

              <p className="text-[11px] text-muted-foreground">
                Booking will assign this specialist to the selected project stages and track logged hours in the project cost ledger.
              </p>
            </div>

            <div className="p-3 bg-slate-950/60 border-t border-slate-800 flex items-center justify-end gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setBookingContractor(null)}
                className="text-xs text-muted-foreground"
              >
                Cancel
              </Button>
              <Button
                size="sm"
                onClick={handleBookContractor}
                disabled={isBooking}
                className="bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold flex items-center gap-1.5 shadow-sm"
              >
                {isBooking ? <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" /> : null}
                Confirm Booking
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
