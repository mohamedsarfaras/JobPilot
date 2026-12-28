const pad = (n) => String(n).padStart(2, '0');
const localDateStr = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const todayStr = () => localDateStr(new Date());
export const daysBetween = (fromISO, toISO) => {
  if (!fromISO || !toISO) return null;
  const a = new Date(fromISO); const b = new Date(toISO);
  if (isNaN(a.getTime()) || isNaN(b.getTime())) return null;
  const a0 = new Date(a.getFullYear(), a.getMonth(), a.getDate());
  const b0 = new Date(b.getFullYear(), b.getMonth(), b.getDate());
  return Math.round((b0 - a0) / 86400000);
};
export const trunc = (s, n) => { if (!s) return ''; const t = String(s).replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n) + '…' : t; };
export const dateOnly = (v) => (v ? String(v).split('T')[0] : '');

export function buildAiBrief({ profile, careerRoles, applications, contacts, tasks, dailyNotes, preferences, streak }) {
  const today = todayStr();

  const hasReached = (app, st) => app.status === st || (app.statusHistory || []).some(h => h.to === st);
  const interviews = applications.filter(a => hasReached(a, 'Interview')).length;
  const offers = applications.filter(a => hasReached(a, 'Selected')).length;
  const rejections = applications.filter(a => hasReached(a, 'Rejected')).length;
  const appliedLast7 = applications.filter(a => { const d = daysBetween(dateOnly(a.appliedDate), today); return d !== null && d >= 0 && d <= 7; }).length;
  const appliedLast30 = applications.filter(a => { const d = daysBetween(dateOnly(a.appliedDate), today); return d !== null && d >= 0 && d <= 30; }).length;
  const responseRate = applications.length > 0 ? Math.round(((interviews + rejections) / applications.length) * 100) : 0;

  const dueApps = applications.filter(a => a.status === 'Follow-up');
  const dueContacts = contacts.filter(c => c.responseStatus === 'Follow-up');

  let md = `# JobPilot — AI Career Brief\n\n`;
  md += `> ⚠️ This file contains personal job-search data. Review it before pasting into any AI tool.\n\n`;
  md += `**Generated:** ${new Date().toLocaleString()}\n`;
  md += `**Today:** ${today}\n\n`;

  md += `---\n\n## The Prompt\n\n`;
  md += `You are an expert career coach and job-search strategist. Below is a full snapshot of my job search: my profile, my target career roles, every application with its status history, my networking contacts, my tasks, my recent daily logs, and derived statistics.\n\n`;
  md += `Please analyze it and reply in **Markdown** with the following sections:\n\n`;
  md += `1. **Pipeline Health** — summarize where my search stands. Call out what's working and what's stalling (use the stats and days-in-status).\n`;
  md += `2. **Top 5 Priority Actions for This Week** — ranked, specific, and actionable. Each action should say what to do, to whom (company/contact), and why.\n`;
  md += `3. **Follow-ups to Send Now** — for each application/contact currently in Follow-up, give a short draft message (email or LinkedIn) I can adapt.\n`;
  md += `4. **Profile & Role Gaps** — compare my primary role's skills/projects against the roles and companies I'm targeting. What's missing or weakly represented?\n`;
  md += `5. **Application Quality** — based on the roles, salaries, sources, and statuses, where am I under- or over-indexing? Which sources are producing interviews?\n`;
  md += `6. **Networking Plan** — who to contact next and what to say, based on my contacts and their referral/response status.\n`;
  md += `7. **7-Day Plan** — a day-by-day plan (Day 1 to Day 7) with concrete tasks.\n`;
  md += `8. **Risks & Blind Spots** — anything I'm likely overlooking (stale applications, missing follow-ups, over-reliance on one source, etc.).\n\n`;
  md += `Be concise, use tables where helpful, and avoid generic advice — ground every recommendation in the data below.\n\n`;

  md += `---\n\n## 1. Profile\n\n`;
  md += `- **Name:** ${[profile.firstName, profile.lastName].filter(Boolean).join(' ') || profile.name || 'N/A'}\n`;
  md += `- **Email:** ${profile.email || 'N/A'}\n`;
  md += `- **Phone:** ${profile.phone || 'N/A'}\n`;
  md += `- **LinkedIn:** ${profile.linkedin || 'N/A'}\n`;
  md += `- **GitHub:** ${profile.github || 'N/A'}\n\n`;

  md += `## 2. Career Roles\n\n`;
  if ((careerRoles || []).length === 0) {
    md += `_No career roles added._\n\n`;
  } else {
    (careerRoles || []).forEach(r => {
      md += `### ${r.title || 'Untitled Role'}${r.isPrimary ? ' — PRIMARY' : ''}\n\n`;
      if (r.aboutMe) md += `**About:** ${r.aboutMe}\n\n`;
      if (r.resumeUrl) md += `- **Resume:** ${r.resumeUrl}\n`;
      if (r.portfolioUrl) md += `- **Portfolio:** ${r.portfolioUrl}\n`;
      if ((r.skills || []).length) md += `- **Skills:** ${r.skills.join(', ')}\n`;
      if ((r.projects || []).length) {
        md += `- **Projects:**\n`;
        r.projects.forEach(p => {
          md += `  - ${p.label || 'Untitled'}${p.url ? ` (${p.url})` : ''}${p.description ? ` — ${p.description}` : ''}\n`;
        });
      }
      md += `\n`;
    });
  }

  md += `## 3. Job Search Stats\n\n`;
  md += `| Metric | Value |\n|---|---|\n`;
  md += `| Total Applications | ${applications.length} |\n`;
  md += `| Interviews (ever) | ${interviews} |\n`;
  md += `| Offers (ever) | ${offers} |\n`;
  md += `| Rejections (ever) | ${rejections} |\n`;
  md += `| Contacts | ${contacts.length} |\n`;
  md += `| Response Rate (interviews+rejections / total) | ${responseRate}% |\n`;
  md += `| Applications last 7 days | ${appliedLast7} |\n`;
  md += `| Applications last 30 days | ${appliedLast30} |\n`;
  md += `| Follow-ups currently due | ${dueApps.length + dueContacts.length} |\n`;
  md += `\n**Funnel:** Applied (${applications.length}) → Interview (${interviews}) → Offer (${offers})\n\n`;

  md += `## 4. Applications (grouped by status)\n\n`;
  if (applications.length === 0) {
    md += `_No applications._\n\n`;
  } else {
    const statuses = ['Applied','Assessment','Interview','Follow-up','Selected','Rejected','No Response','Withdrawn'];
    const byStatus = {};
    statuses.forEach(s => byStatus[s] = []);
    applications.forEach(a => { (byStatus[a.status] || (byStatus[a.status] = [])).push(a); });

    statuses.forEach(st => {
      const list = byStatus[st];
      if (!list || list.length === 0) return;
      md += `### ${st} (${list.length})\n\n`;
      list.sort((a, b) => new Date(b.appliedDate) - new Date(a.appliedDate));
      list.forEach(a => {
        const appliedDays = daysBetween(dateOnly(a.appliedDate), today);
        const hist = a.statusHistory || [];
        const lastChange = hist.length ? hist[hist.length - 1].at : a.createdAt;
        const inStatusDays = lastChange ? daysBetween(dateOnly(lastChange), today) : null;
        md += `- **${a.company}** — ${a.jobTitle}`;
        if (a.location) md += ` · ${a.location}`;
        md += `\n  - Applied: ${dateOnly(a.appliedDate) || 'N/A'}${appliedDays !== null ? ` (${appliedDays}d ago)` : ''}`;
        md += ` · Status: ${a.status}${inStatusDays !== null ? ` (${inStatusDays}d in status)` : ''}`;
        if (a.followUpDate) md += ` · Follow-up: ${dateOnly(a.followUpDate)}`;
        if (a.source) md += ` · Source: ${a.source}`;
        if (a.salary) md += ` · Salary: ${a.salary}`;
        if (a.recruiterName) md += ` · Recruiter: ${a.recruiterName}`;
        md += `\n`;
        if (a.notes) md += `  - Notes: ${trunc(a.notes, 200)}\n`;
        if ((a.statusHistory || []).length > 1) {
          const timeline = a.statusHistory.map(h => `${h.from || '∅'}→${h.to}${h.note ? ` (${h.note})` : ''}`).join(' | ');
          md += `  - History: ${timeline}\n`;
        }
      });
      md += `\n`;
    });
  }

  md += `## 5. Follow-ups Due Now\n\n`;
  if (dueApps.length === 0 && dueContacts.length === 0) {
    md += `_None._\n\n`;
  } else {
    if (dueApps.length) {
      md += `**Applications in Follow-up:**\n`;
      dueApps.forEach(a => {
        const d = daysBetween(dateOnly(a.followUpDate) || dateOnly(a.appliedDate), today);
        md += `- ${a.company} — ${a.jobTitle}${d !== null ? ` (${d}d waiting)` : ''}\n`;
      });
      md += `\n`;
    }
    if (dueContacts.length) {
      md += `**Contacts in Follow-up:**\n`;
      dueContacts.forEach(c => {
        const d = daysBetween(dateOnly(c.nextFollowUp), today);
        md += `- ${c.fullName} — ${c.company || 'Independent'}${d !== null ? ` (${d}d waiting)` : ''}\n`;
      });
      md += `\n`;
    }
  }

  md += `## 6. Contacts (grouped by response status)\n\n`;
  if (contacts.length === 0) {
    md += `_No contacts._\n\n`;
  } else {
    const cStatuses = ['Not Contacted','Message Sent','In Conversation','Follow-up','No Response'];
    const byStatus = {};
    cStatuses.forEach(s => byStatus[s] = []);
    contacts.forEach(c => { (byStatus[c.responseStatus] || (byStatus[c.responseStatus] = [])).push(c); });
    cStatuses.forEach(st => {
      const list = byStatus[st];
      if (!list || list.length === 0) return;
      md += `### ${st} (${list.length})\n\n`;
      list.forEach(c => {
        md += `- **${c.fullName}**${c.designation ? ` — ${c.designation}` : ''}${c.company ? ` @ ${c.company}` : ''}`;
        md += ` · Type: ${c.contactType || 'N/A'}`;
        if (c.referralStatus) md += ` · Referral: ${c.referralStatus}`;
        if (c.nextFollowUp) md += ` · Follow-up: ${dateOnly(c.nextFollowUp)}`;
        if ((c.linkedApplicationIds || []).length) md += ` · Linked apps: ${c.linkedApplicationIds.length}`;
        md += `\n`;
        const hist = c.conversationHistory || [];
        if (hist.length) {
          const last = hist[hist.length - 1];
          md += `  - Last conversation (${dateOnly(last.at)}): ${trunc(last.note, 150)}\n`;
        }
      });
      md += `\n`;
    });
  }

  md += `## 7. Tasks & Consistency\n\n`;
  md += `- **Day Streak:** ${streak}\n`;
  md += `- **Pending tasks today:** ${tasks.filter(t => dateOnly(t.date) >= today && !t.completed).length}\n`;
  md += `- **Missed/overdue tasks:** ${tasks.filter(t => !t.completed && dateOnly(t.date) < today).length}\n`;
  const completedLast7 = tasks.filter(t => t.completed && t.completedAt && (daysBetween(dateOnly(t.completedAt), today) >= 0 && daysBetween(dateOnly(t.completedAt), today) <= 7)).length;
  md += `- **Completed last 7 days:** ${completedLast7}\n\n`;

  md += `## 8. Recent Daily Logs\n\n`;
  const recentNotes = [...dailyNotes].filter(n => dateOnly(n.date)).sort((a, b) => dateOnly(b.date).localeCompare(dateOnly(a.date))).slice(0, 3);
  if (recentNotes.length === 0) {
    md += `_No daily logs._\n\n`;
  } else {
    recentNotes.forEach(n => {
      md += `### ${dateOnly(n.date)}\n`;
      if (n.accomplished) md += `- **Accomplished:** ${trunc(n.accomplished, 150)}\n`;
      if (n.problems) md += `- **Problems:** ${trunc(n.problems, 150)}\n`;
      if (n.tomorrow) md += `- **Tomorrow:** ${trunc(n.tomorrow, 150)}\n`;
      if (n.otherNotes) md += `- **Other:** ${trunc(n.otherNotes, 150)}\n`;
      md += `\n`;
    });
  }

  md += `## 9. Preferences / Daily Goals\n\n`;
  md += `- **Apply to X companies/day:** ${preferences?.recommendApps || 10}\n`;
  md += `- **Contact X recruiters/day:** ${preferences?.recommendContacts || 5}\n`;
  md += `- **Today's applications:** ${applications.filter(a => dateOnly(a.appliedDate) === today).length}\n`;
  md += `- **Today's new contacts:** ${contacts.filter(c => dateOnly(c.firstContacted) === today).length}\n\n`;

  md += `---\n\n_End of brief. Please respond with the analysis sections requested above._\n`;
  return md;
}