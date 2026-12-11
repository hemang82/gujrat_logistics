"use client"

import React, { useState, useEffect, useRef, useCallback } from "react"
import { createPortal } from "react-dom"
import { format, subDays } from "date-fns"
import {
  Calendar as CalendarIcon,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  X,
} from "lucide-react"

import { cn } from "@/lib/utils"
import { Calendar } from "@/components/ui/calendar"

interface DatePickerProps {
  value?: string
  onChange?: (date: string) => void
  placeholder?: string
  className?: string
  disabled?: boolean
  pickerType?: "date" | "month"
}

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr",
  "May", "Jun", "Jul", "Aug",
  "Sep", "Oct", "Nov", "Dec",
]

function toLocalYMD(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, "0")
  const day = String(d.getDate()).padStart(2, "0")
  return `${y}-${m}-${day}`
}

export function DatePicker({
  value,
  onChange,
  placeholder = "Pick a date",
  className,
  disabled = false,
  pickerType = "date",
}: DatePickerProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [mounted, setMounted] = useState(false)
  const [viewMode, setViewMode] = useState<"days" | "months">(
    pickerType === "month" ? "months" : "days"
  )
  const [coords, setCoords] = useState<{ top: number; left: number }>({
    top: 0,
    left: 0,
  })

  const triggerRef = useRef<HTMLButtonElement>(null)
  const popoverRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setMounted(true)
  }, [])

  // Parse YYYY-MM-DD or YYYY-MM safely without UTC timezone shift
  const date = React.useMemo(() => {
    if (!value) return undefined
    const parts = value.split("-")
    if (parts.length === 2 && pickerType === "month") {
      const y = parseInt(parts[0], 10)
      const m = parseInt(parts[1], 10) - 1
      if (!isNaN(y) && !isNaN(m)) {
        return new Date(y, m, 1)
      }
    }
    if (parts.length === 3) {
      const y = parseInt(parts[0], 10)
      const m = parseInt(parts[1], 10) - 1
      const d = parseInt(parts[2], 10)
      if (!isNaN(y) && !isNaN(m) && !isNaN(d)) {
        return new Date(y, m, d)
      }
    }
    const parsed = new Date(value)
    return isNaN(parsed.getTime()) ? undefined : parsed
  }, [value, pickerType])

  const [displayMonth, setDisplayMonth] = useState<Date>(() => date || new Date())

  useEffect(() => {
    if (isOpen) {
      setDisplayMonth(date || new Date())
      setViewMode(pickerType === "month" ? "months" : "days")
    }
  }, [isOpen, date, pickerType])

  const computeCoords = useCallback(() => {
    if (!triggerRef.current) return null
    const rect = triggerRef.current.getBoundingClientRect()
    const popoverWidth = 276
    const popoverHeight = 336

    const spaceBelow = window.innerHeight - rect.bottom
    const openUp = spaceBelow < popoverHeight && rect.top > popoverHeight

    let left = rect.right - popoverWidth
    if (left < 12) {
      left = Math.max(12, rect.left)
    }
    if (left + popoverWidth > window.innerWidth - 12) {
      left = Math.max(12, window.innerWidth - popoverWidth - 12)
    }

    const top = openUp ? rect.top - popoverHeight - 6 : rect.bottom + 6
    return { top, left }
  }, [])

  const updatePosition = useCallback(() => {
    const next = computeCoords()
    if (next) setCoords(next)
  }, [computeCoords])

  const handleToggle = () => {
    if (disabled) return
    if (!isOpen) {
      const next = computeCoords()
      if (next) setCoords(next)
      setDisplayMonth(date || new Date())
      setViewMode(pickerType === "month" ? "months" : "days")
      setIsOpen(true)
    } else {
      setIsOpen(false)
    }
  }

  useEffect(() => {
    if (!isOpen) return
    updatePosition()

    function handleClickOutside(event: MouseEvent) {
      const target = event.target as Node
      if (
        triggerRef.current?.contains(target) ||
        popoverRef.current?.contains(target)
      ) {
        return
      }
      setIsOpen(false)
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setIsOpen(false)
      }
    }

    function handleReposition() {
      updatePosition()
    }

    document.addEventListener("mousedown", handleClickOutside)
    document.addEventListener("keydown", handleKeyDown)
    window.addEventListener("resize", handleReposition)
    window.addEventListener("scroll", handleReposition, true)

    return () => {
      document.removeEventListener("mousedown", handleClickOutside)
      document.removeEventListener("keydown", handleKeyDown)
      window.removeEventListener("resize", handleReposition)
      window.removeEventListener("scroll", handleReposition, true)
    }
  }, [isOpen, updatePosition])

  const handleSelectDate = (selected?: Date) => {
    if (selected) {
      onChange?.(toLocalYMD(selected))
    } else {
      onChange?.("")
    }
    setIsOpen(false)
  }

  return (
    <div className="relative w-full">
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        onClick={handleToggle}
        className={cn(
          "flex w-full h-9 items-center justify-between text-left font-medium text-slate-800 bg-white rounded-[5px] border border-slate-300/85 shadow-none hover:border-slate-400/80 focus:outline-none focus:bg-[#F0FDFA] focus:border-2 focus:border-brand-primary focus:shadow-[0_0_0_3px_rgba(15,118,110,0.14)] focus-visible:outline-none focus-visible:bg-[#F0FDFA] focus-visible:border-2 focus-visible:border-brand-primary focus-visible:shadow-[0_0_0_3px_rgba(15,118,110,0.14)] focus-visible:ring-0 px-2.5 text-xs cursor-pointer select-none transition-colors disabled:opacity-50 disabled:cursor-not-allowed",
          !date && "text-slate-500 font-normal",
          isOpen && "bg-[#F0FDFA] border-2 border-brand-primary shadow-[0_0_0_3px_rgba(15,118,110,0.14)] ring-0",
          className
        )}
      >
        <div className="flex items-center min-w-0 gap-1.5">
          <CalendarIcon className="h-3.5 w-3.5 text-brand-primary shrink-0" />
          <span className="truncate tabular-nums">
            {date
              ? format(date, pickerType === "month" ? "MMMM yyyy" : "dd/MM/yyyy")
              : placeholder}
          </span>
        </div>

        <div className="flex items-center shrink-0 ml-1">
          {date && !disabled ? (
            <span
              role="button"
              tabIndex={-1}
              title="Clear date"
              onClick={(e) => {
                e.stopPropagation()
                onChange?.("")
                setIsOpen(false)
              }}
              className="p-0.5 rounded hover:bg-slate-100 text-slate-400 hover:text-rose-500 transition-colors"
            >
              <X className="h-3.5 w-3.5" />
            </span>
          ) : (
            <ChevronDown
              className={cn(
                "h-3.5 w-3.5 text-slate-400 shrink-0 transition-transform duration-150",
                isOpen && "rotate-180 text-brand-primary"
              )}
            />
          )}
        </div>
      </button>

      {mounted &&
        isOpen &&
        createPortal(
          <div
            ref={popoverRef}
            style={{
              position: "fixed",
              top: `${coords.top}px`,
              left: `${coords.left}px`,
              width: "276px",
            }}
            className="z-[9999] bg-white rounded-[4px] border border-slate-300 shadow-sm p-2.5"
          >
            {/* Custom SaaS Header: Clickable Month/Year to toggle Month-Year Grid */}
            <div className="flex items-center justify-between px-1 pb-2 mb-1 border-b border-slate-100">
              <button
                type="button"
                onClick={() => {
                  const d = new Date(displayMonth)
                  if (viewMode === "days") {
                    d.setMonth(d.getMonth() - 1)
                  } else {
                    d.setFullYear(d.getFullYear() - 1)
                  }
                  setDisplayMonth(d)
                }}
                className="h-7 w-7 rounded-lg flex items-center justify-center text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
                title={viewMode === "days" ? "Previous month" : "Previous year"}
              >
                <ChevronLeft className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => {
                  if (pickerType === "month") return
                  setViewMode((prev) => (prev === "days" ? "months" : "days"))
                }}
                className={cn(
                  "inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold text-slate-800 transition-colors",
                  pickerType === "month"
                    ? "cursor-default"
                    : "hover:bg-brand-primary/10 hover:text-brand-primary cursor-pointer"
                )}
              >
                <span>
                  {viewMode === "days"
                    ? format(displayMonth, "MMMM yyyy")
                    : format(displayMonth, "yyyy")}
                </span>
                {pickerType !== "month" && (
                  <ChevronDown
                    className={cn(
                      "h-3.5 w-3.5 text-slate-400 transition-transform duration-150",
                      viewMode === "months" && "rotate-180 text-brand-primary"
                    )}
                  />
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  const d = new Date(displayMonth)
                  if (viewMode === "days") {
                    d.setMonth(d.getMonth() + 1)
                  } else {
                    d.setFullYear(d.getFullYear() + 1)
                  }
                  setDisplayMonth(d)
                }}
                className="h-7 w-7 rounded-lg flex items-center justify-center text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
                title={viewMode === "days" ? "Next month" : "Next year"}
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>

            {viewMode === "days" ? (
              <Calendar
                mode="single"
                selected={date}
                month={displayMonth}
                onMonthChange={setDisplayMonth}
                hideNavigation
                autoFocus={false}
                onSelect={handleSelectDate}
                className="w-full p-0"
                classNames={{
                  month_caption: "hidden",
                  today:
                    "bg-brand-primary/10 text-brand-primary font-semibold rounded-md",
                  day_button:
                    "hover:bg-brand-primary/10 hover:text-brand-primary rounded-md",
                }}
              />
            ) : (
              /* Custom SaaS 3x4 Month Grid */
              <div className="grid grid-cols-3 gap-1.5 py-2">
                {MONTHS.map((mName, idx) => {
                  const isCurrentSelected =
                    displayMonth.getMonth() === idx
                  return (
                    <button
                      key={mName}
                      type="button"
                      onClick={() => {
                        const updated = new Date(displayMonth)
                        updated.setMonth(idx)
                        setDisplayMonth(updated)
                        if (pickerType === "month") {
                          const y = updated.getFullYear()
                          const m = String(idx + 1).padStart(2, "0")
                          onChange?.(`${y}-${m}`)
                          setIsOpen(false)
                        } else {
                          setViewMode("days")
                        }
                      }}
                      className={cn(
                        "h-9 rounded-lg text-xs font-semibold transition-colors cursor-pointer",
                        isCurrentSelected
                          ? "bg-brand-primary text-white"
                          : "text-slate-700 hover:bg-brand-primary/10 hover:text-brand-primary"
                      )}
                    >
                      {mName}
                    </button>
                  )
                })}
              </div>
            )}

            {/* Quick Presets Bar */}
            <div className="flex items-center justify-between gap-1.5 pt-2 mt-2 border-t border-slate-100 px-0.5">
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault()
                  onChange?.("")
                  setIsOpen(false)
                }}
                className="text-[11px] font-semibold text-slate-500 hover:text-slate-800 px-2 py-1 rounded-md hover:bg-slate-100 transition-colors cursor-pointer"
              >
                Clear
              </button>

              {pickerType === "month" ? (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault()
                      onChange?.(format(new Date(), "yyyy-MM"))
                      setIsOpen(false)
                    }}
                    className="text-[11px] font-semibold text-white bg-brand-primary hover:bg-brand-primary-dark px-2.5 py-1 rounded-md transition-colors cursor-pointer"
                  >
                    This Month
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault()
                      onChange?.(toLocalYMD(subDays(new Date(), 1)))
                      setIsOpen(false)
                    }}
                    className="text-[11px] font-semibold text-slate-600 hover:text-slate-900 px-2.5 py-1 bg-slate-100 hover:bg-slate-200/80 rounded-md transition-colors cursor-pointer"
                  >
                    Yesterday
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault()
                      onChange?.(toLocalYMD(new Date()))
                      setIsOpen(false)
                    }}
                    className="text-[11px] font-semibold text-white bg-brand-primary hover:bg-brand-primary-dark px-2.5 py-1 rounded-md transition-colors cursor-pointer"
                  >
                    Today
                  </button>
                </div>
              )}
            </div>
          </div>,
          document.body
        )}
    </div>
  )
}
