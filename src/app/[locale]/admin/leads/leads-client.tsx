"use client";

import * as React from "react";
import { formatDate } from "@/lib/utils";
import { MessageCircle, Search, Filter, Phone, Mail, CheckCircle, Clock } from "lucide-react";

interface LeadItem {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  source: string;
  status: string;
  notes: string | null;
  courseTitle: string;
  createdAt: string;
}

export function LeadsClient({
  locale,
  initialLeads,
}: {
  locale: string;
  initialLeads: LeadItem[];
}) {
  const isBn = locale === "bn";
  const [leads, setLeads] = React.useState<LeadItem[]>(initialLeads);
  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("ALL");

  const filteredLeads = leads.filter((lead) => {
    const matchesSearch =
      lead.name.toLowerCase().includes(search.toLowerCase()) ||
      lead.phone.includes(search) ||
      (lead.email && lead.email.toLowerCase().includes(search.toLowerCase()));

    const matchesStatus = statusFilter === "ALL" || lead.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const updateLeadStatus = async (id: string, newStatus: string) => {
    try {
      const res = await fetch(`/api/admin/leads/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      if (res.ok) {
        setLeads((prev) =>
          prev.map((l) => (l.id === id ? { ...l, status: newStatus } : l))
        );
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-[var(--foreground)]">
            {isBn ? "আগ্রহী শিক্ষার্থী ও ফলো-আপ" : "Leads & Follow-up CRM"}
          </h1>
          <p className="text-xs text-[var(--muted-foreground)] mt-0.5">
            {isBn
              ? "ওয়েবসাইট ও ফ্রি মক টেস্ট থেকে আসা সব আগ্রহী শিক্ষার্থীর তালিকা ও WhatsApp যোগাযোগ।"
              : "Track incoming leads from the enroll form and free mock test registrations."}
          </p>
        </div>

        {/* Filter & Search */}
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[var(--muted-foreground)] absolute left-3 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isBn ? "নাম বা ফোন দিয়ে খুঁজুন..." : "Search name or phone..."}
              className="pl-8 pr-3 py-1.5 text-xs rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--foreground)] focus:outline-none focus:border-[var(--primary)]"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-1.5 text-xs rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--foreground)] focus:outline-none focus:border-[var(--primary)]"
          >
            <option value="ALL">{isBn ? "সকল স্ট্যাটাস" : "All Status"}</option>
            <option value="NEW">NEW</option>
            <option value="CONTACTED">CONTACTED</option>
            <option value="FOLLOW_UP">FOLLOW_UP</option>
            <option value="ENROLLED">ENROLLED</option>
            <option value="ARCHIVED">ARCHIVED</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[var(--surface-muted)] text-[var(--foreground)] font-bold border-b border-[var(--border)]">
              <tr>
                <th className="p-3.5">নাম ও যোগাযোগের তথ্য</th>
                <th className="p-3.5">কোর্স</th>
                <th className="p-3.5">উৎস (Source)</th>
                <th className="p-3.5">তারিখ</th>
                <th className="p-3.5">স্ট্যাটাস</th>
                <th className="p-3.5 text-right">হোয়াটসঅ্যাপ চ্যাট</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {filteredLeads.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-[var(--muted-foreground)]">
                    {isBn ? "কোনো লিড পাওয়া যায়নি।" : "No leads found."}
                  </td>
                </tr>
              ) : (
                filteredLeads.map((lead) => (
                  <tr key={lead.id} className="hover:bg-[var(--surface-muted)]/50 transition-colors">
                    <td className="p-3.5">
                      <span className="font-bold text-[var(--foreground)] block text-sm">{lead.name}</span>
                      <div className="flex items-center gap-2 text-[11px] text-[var(--muted-foreground)] mt-0.5">
                        <span className="flex items-center gap-1">
                          <Phone className="w-3 h-3" />
                          <span>{lead.phone}</span>
                        </span>
                        {lead.email && (
                          <span className="flex items-center gap-1">
                            <Mail className="w-3 h-3" />
                            <span>{lead.email}</span>
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="p-3.5 font-medium text-[var(--foreground)]">
                      {lead.courseTitle}
                    </td>

                    <td className="p-3.5">
                      <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-[var(--surface-muted)] text-[var(--foreground)]">
                        {lead.source}
                      </span>
                    </td>

                    <td className="p-3.5 text-[var(--muted-foreground)]">
                      {formatDate(lead.createdAt, locale)}
                    </td>

                    <td className="p-3.5">
                      <select
                        value={lead.status}
                        onChange={(e) => updateLeadStatus(lead.id, e.target.value)}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-bold border ${
                          lead.status === "ENROLLED"
                            ? "bg-emerald-500/10 text-emerald-700 border-emerald-500/30"
                            : lead.status === "NEW"
                            ? "bg-rose-500/10 text-rose-700 border-rose-500/30"
                            : "bg-amber-500/10 text-amber-700 border-amber-500/30"
                        }`}
                      >
                        <option value="NEW">NEW</option>
                        <option value="CONTACTED">CONTACTED</option>
                        <option value="FOLLOW_UP">FOLLOW_UP</option>
                        <option value="ENROLLED">ENROLLED</option>
                        <option value="ARCHIVED">ARCHIVED</option>
                      </select>
                    </td>

                    <td className="p-3.5 text-right">
                      <a
                        href={`https://wa.me/${lead.phone.replace(/[^0-9]/g, "")}?text=${encodeURIComponent(
                          `হ্যালো ${lead.name}, হাসিব খান একাডেমি থেকে সেন্সেই বলছি। আপনার ভর্তির বিষয়ে কথা বলতে নক দিলাম।`
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-bold hover:bg-emerald-700 transition-colors"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>Chat</span>
                      </a>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
