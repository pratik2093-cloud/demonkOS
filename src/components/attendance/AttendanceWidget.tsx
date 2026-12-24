"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { LogIn, LogOut, CheckCircle2, Clock, Calendar } from "lucide-react"

interface AttendanceRecord {
  id: string
  user_id: string
  date: string
  check_in: string | null
  check_out: string | null
  status: string
  notes: string | null
}

export function AttendanceWidget({ currentUserId }: { currentUserId: string }) {
  const [record, setRecord] = useState<AttendanceRecord | null>(null)
  const [loading, setLoading] = useState(false)
  const [elapsed, setElapsed] = useState<string>("00:00:00")

  const todayStr = new Date().toISOString().split("T")[0]

  const loadTodayAttendance = async () => {
    try {
      const res = await fetch(`/api/attendance?date=${todayStr}`)
      if (res.ok) {
        const data = await res.json()
        const myRecord = Array.isArray(data) ? data.find((r: any) => r.user_id === currentUserId) : null
        setRecord(myRecord ?? null)
      }
    } catch (err) {
      console.error("Failed to load attendance", err)
    }
  }

  useEffect(() => {
    const timer = setTimeout(() => { void loadTodayAttendance() }, 0)
    return () => clearTimeout(timer)
  }, [currentUserId])

  // Timer for elapsed working hours
  useEffect(() => {
    if (!record?.check_in || record?.check_out) return

    const interval = setInterval(() => {
      const start = new Date(record.check_in!).getTime()
      const now = new Date().getTime()
      const diffSec = Math.max(0, Math.floor((now - start) / 1000))
      const h = Math.floor(diffSec / 3600)
      const m = Math.floor((diffSec % 3600) / 60)
      const s = diffSec % 60
      setElapsed(`${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`)
    }, 1000)

    return () => clearInterval(interval)
  }, [record?.check_in, record?.check_out])

  const handleAction = async (action: "CHECK_IN" | "CHECK_OUT") => {
    try {
      setLoading(true)
      const res = await fetch("/api/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      })
      if (res.ok) {
        const updated = await res.json()
        setRecord(updated)
      }
    } catch (err) {
      console.error(`Failed to ${action}`, err)
    } finally {
      setLoading(false)
    }
  }

  const isCheckedIn = !!record?.check_in
  const isCheckedOut = !!record?.check_out

  return (
    <Card className="glass border-border/50">
      <CardHeader className="pb-2 flex flex-row items-center justify-between">
        <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
          <Calendar className="h-3.5 w-3.5 text-primary" />
          Today&apos;s Attendance
        </CardTitle>
        <Badge
          variant={isCheckedOut ? "secondary" : isCheckedIn ? "success" : "orange"}
          className="text-[10px] px-1.5 py-0"
        >
          {isCheckedOut ? "Checked Out" : isCheckedIn ? "Working" : "Not Checked In"}
        </Badge>
      </CardHeader>
      <CardContent className="space-y-3 pt-1">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs text-muted-foreground">Status / Hours</p>
            <p className="text-lg font-mono font-bold text-foreground">
              {isCheckedIn && !isCheckedOut ? elapsed : isCheckedOut ? "Shift Finished" : "— : — : —"}
            </p>
          </div>
          {record?.check_in && (
            <div className="text-right">
              <p className="text-[11px] text-muted-foreground">Check-in at</p>
              <p className="text-xs font-mono font-semibold text-primary">
                {new Date(record.check_in).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </p>
            </div>
          )}
        </div>

        <div className="flex gap-2">
          {!isCheckedIn ? (
            <Button
              onClick={() => handleAction("CHECK_IN")}
              disabled={loading}
              className="w-full h-8 text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white flex items-center justify-center gap-1.5"
            >
              <LogIn className="h-3.5 w-3.5" />
              Check In
            </Button>
          ) : !isCheckedOut ? (
            <Button
              onClick={() => handleAction("CHECK_OUT")}
              disabled={loading}
              variant="outline"
              className="w-full h-8 text-xs font-semibold border-destructive/50 text-destructive hover:bg-destructive/10 flex items-center justify-center gap-1.5"
            >
              <LogOut className="h-3.5 w-3.5" />
              Check Out
            </Button>
          ) : (
            <div className="w-full py-1 text-center text-xs text-muted-foreground flex items-center justify-center gap-1">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
              Logged for today
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
