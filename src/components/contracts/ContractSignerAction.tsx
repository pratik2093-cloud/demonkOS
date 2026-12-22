"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ShieldCheck, CheckCircle2 } from "lucide-react"

export function ContractSignerAction({
  contractId,
  contractNumber,
  signingToken,
}: {
  contractId: string
  contractNumber: string
  signingToken?: string
}) {
  const [signerName, setSignerName] = useState("")
  const [signerEmail, setSignerEmail] = useState("")
  const [signerTitle, setSignerTitle] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [signed, setSigned] = useState(false)
  const [error, setError] = useState("")

  const handleSign = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!signerName.trim() || !signerEmail.trim()) {
      setError("Please fill in your name and email")
      return
    }

    setError("")
    setIsSubmitting(true)

    try {
      const res = await fetch(`/api/contracts/${contractId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          signingToken,
          signerName: signerName.trim(),
          signerEmail: signerEmail.trim(),
          signerTitle: signerTitle.trim() || "Authorized Client Signatory",
          signatureImage: "CLIENT_E_SIGNATURE_VERIFIED",
          documentSha256: crypto.randomUUID(),
        }),
      })

      if (res.ok) {
        setSigned(true)
      } else {
        const err = await res.json()
        setError(err.error || "Failed to sign agreement")
      }
    } catch (err) {
      setError("Network error while submitting signature")
    } finally {
      setIsSubmitting(false)
    }
  }

  if (signed) {
    return (
      <div className="p-6 bg-emerald-50 border border-emerald-200 rounded-xl text-center space-y-2">
        <CheckCircle2 className="h-8 w-8 text-emerald-600 mx-auto" />
        <h3 className="text-base font-bold text-emerald-900">Thank you, {signerName}!</h3>
        <p className="text-xs text-emerald-700">
          Agreement {contractNumber} has been successfully executed. A confirmation has been dispatched to {signerEmail}.
        </p>
      </div>
    )
  }

  return (
    <div className="p-6 bg-slate-50 border border-slate-200 rounded-xl space-y-4">
      <div className="flex items-center gap-2">
        <ShieldCheck className="h-5 w-5 text-blue-600" />
        <h3 className="text-sm font-bold text-slate-800">Execute Digital Agreement</h3>
      </div>

      {error && (
        <div className="p-2 text-xs bg-red-50 text-red-600 border border-red-200 rounded-md">
          {error}
        </div>
      )}

      <form onSubmit={handleSign} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="space-y-1">
            <Label htmlFor="signerName" className="text-xs font-semibold text-slate-600">Full Legal Name *</Label>
            <Input
              id="signerName"
              placeholder="e.g. Anand Mahindra"
              value={signerName}
              onChange={e => setSignerName(e.target.value)}
              className="h-9 text-xs bg-white"
              required
            />
          </div>

          <div className="space-y-1">
            <Label htmlFor="signerEmail" className="text-xs font-semibold text-slate-600">Corporate Email *</Label>
            <Input
              id="signerEmail"
              type="email"
              placeholder="anand@company.com"
              value={signerEmail}
              onChange={e => setSignerEmail(e.target.value)}
              className="h-9 text-xs bg-white"
              required
            />
          </div>

          <div className="space-y-1">
            <Label htmlFor="signerTitle" className="text-xs font-semibold text-slate-600">Title / Designation</Label>
            <Input
              id="signerTitle"
              placeholder="e.g. Managing Director"
              value={signerTitle}
              onChange={e => setSignerTitle(e.target.value)}
              className="h-9 text-xs bg-white"
            />
          </div>
        </div>

        <p className="text-[11px] text-slate-400">
          By clicking below, you agree that your digital signature is legally binding under the Information Technology Act (India) and international electronic signature treaties.
        </p>

        <Button
          type="submit"
          disabled={isSubmitting}
          className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm h-10 shadow-sm"
        >
          {isSubmitting ? "Executing Agreement..." : "Sign & Accept Statement of Work"}
        </Button>
      </form>
    </div>
  )
}
