
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Email, EmailPriority, AgentLog, CalendarEvent, AgentStatus } from './types';
import { analyzeEmail } from './services/geminiService';
import { ICONS, WATCH_KEYWORDS, MY_COMPANY } from './constants';

const App: React.FC = () => {
  const [emails, setEmails] = useState<Email[]>([]);
  const [logs, setLogs] = useState<AgentLog[]>([]);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [isAgentActive, setIsAgentActive] = useState(true);
  const [agentStatus, setAgentStatus] = useState<AgentStatus>(AgentStatus.IDLE);
  const [selectedEmail, setSelectedEmail] = useState<Email | null>(null);

  const addLog = (action: string, details: string, type: 'info' | 'success' | 'warning' | 'critical' = 'info', emailId?: string) => {
    const newLog: AgentLog = {
      id: Math.random().toString(36).substr(2, 9),
      timestamp: new Date(),
      emailId,
      action,
      details,
      type
    };
    setLogs(prev => [newLog, ...prev].slice(0, 50));
  };

  // Simulation of incoming email
  const simulateIncomingEmail = useCallback(() => {
    const names = ['John Smith', 'Sarah Chen', 'Michael Scott', 'Emma Watson', 'Global Logistics Inc'];
    const domains = ['tech.io', 'corp.com', 'startup.ai', 'venture.net'];
    const name = names[Math.floor(Math.random() * names.length)];
    const domain = domains[Math.floor(Math.random() * domains.length)];
    
    // Randomly inject high priority triggers
    const isUrgent = Math.random() > 0.6;
    const hasAttachment = Math.random() > 0.4;
    
    const newEmail: Email = {
      id: Math.random().toString(36).substr(2, 9),
      from: `${name.toLowerCase().replace(' ', '.')}@${domain}`,
      senderName: name,
      subject: isUrgent ? `URGENT: Partnership Proposal for 2024` : `Query regarding services`,
      body: `Hello Team,\n\nI am ${name} representing a firm in the ${domain.includes('tech') ? 'SaaS' : 'manufacturing'} sector. We are looking for solutions that help with ${domain.includes('ai') ? 'automation' : 'scaling operations'}. We've attached our requirement document.\n\nBest,\n${name}`,
      timestamp: new Date(),
      hasAttachment: hasAttachment,
      attachmentName: hasAttachment ? 'Proposal_V1.pdf' : undefined,
      priority: EmailPriority.NORMAL, // Will be updated by Agent
      status: 'pending'
    };

    setEmails(prev => [newEmail, ...prev]);
    addLog('System', `New email received from ${newEmail.from}`, 'info', newEmail.id);
  }, []);

  // Agent Loop Logic
  useEffect(() => {
    if (!isAgentActive) return;

    const processNextEmail = async () => {
      const pending = emails.find(e => e.status === 'pending');
      if (!pending) return;

      setAgentStatus(AgentStatus.ANALYZING);
      addLog('Agent', `Analyzing email from ${pending.senderName}...`, 'info', pending.id);

      const analysis = await analyzeEmail(pending);
      
      if (!analysis) {
        addLog('Agent', `Analysis failed for email ${pending.id}`, 'critical', pending.id);
        return;
      }

      const updatedEmail = {
        ...pending,
        priority: analysis.priority as EmailPriority,
        detectedBusinessProfile: analysis.businessProfile,
        summaryBullets: analysis.customizedBullets,
        sentiment: analysis.sentiment,
        status: 'processed' as const
      };

      setEmails(prev => prev.map(e => e.id === pending.id ? updatedEmail : e));
      addLog('Agent', `Priority assigned: ${analysis.priority}`, 'success', pending.id);

      // Rule: If Utmost priority, answer immediately with receipt
      if (updatedEmail.priority === EmailPriority.UTMOST) {
        setAgentStatus(AgentStatus.RESPONDING);
        addLog('Agent', `Sent immediate "Thank You" receipt to ${updatedEmail.from}`, 'success', pending.id);
        
        // Custom 3 bullets brochure email
        setTimeout(() => {
          addLog('Agent', `Sending customized brochure email with tailored bullet points...`, 'success', pending.id);
        }, 2000);

        // Calendar follow-up if interested
        if (updatedEmail.sentiment === 'interested') {
          setAgentStatus(AgentStatus.SCHEDULING);
          const event: CalendarEvent = {
            id: Math.random().toString(36).substr(2, 9),
            title: `Follow-up: ${updatedEmail.senderName} (${updatedEmail.detectedBusinessProfile})`,
            date: new Date(Date.now() + 86400000 * 2).toISOString().split('T')[0],
            time: '10:00 AM',
            participant: updatedEmail.from,
            emailId: updatedEmail.id
          };
          setEvents(prev => [...prev, event]);
          addLog('Agent', `Scheduled follow-up calendar event for ${event.date}`, 'success', pending.id);
        } else {
          addLog('Agent', `Party is ${updatedEmail.sentiment}. Ending interaction workflow.`, 'info', pending.id);
        }
      }

      setAgentStatus(AgentStatus.IDLE);
    };

    const timer = setTimeout(processNextEmail, 2000);
    return () => clearTimeout(timer);
  }, [emails, isAgentActive]);

  return (
    <div className="flex h-screen bg-slate-50 text-slate-900 overflow-hidden">
      {/* Sidebar */}
      <aside className="w-64 bg-slate-900 text-white flex flex-col">
        <div className="p-6 border-b border-slate-800 flex items-center gap-3">
          <div className="bg-blue-600 p-2 rounded-lg">
            <ICONS.Zap className="text-white w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold tracking-tight">Mailroom AI</h1>
        </div>
        <nav className="flex-1 p-4 space-y-2">
          <NavItem active icon={<ICONS.Mail />} label="Inbox" count={emails.filter(e => e.status === 'pending').length} />
          <NavItem icon={<ICONS.Calendar />} label="Calendar" count={events.length} />
          <NavItem icon={<ICONS.Bell />} label="Monitoring" />
        </nav>
        <div className="p-4 border-t border-slate-800">
          <div className="flex items-center gap-2 mb-4">
             <div className={`w-3 h-3 rounded-full ${isAgentActive ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`}></div>
             <span className="text-sm font-medium">{isAgentActive ? `Agent ${agentStatus}` : 'Agent Disabled'}</span>
          </div>
          <button 
            onClick={() => setIsAgentActive(!isAgentActive)}
            className={`w-full py-2 px-4 rounded-lg font-medium transition-colors ${isAgentActive ? 'bg-red-600 hover:bg-red-700' : 'bg-blue-600 hover:bg-blue-700'}`}
          >
            {isAgentActive ? 'Stop Agent' : 'Start Agent'}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b flex items-center justify-between px-8 sticky top-0 z-10">
          <h2 className="text-xl font-semibold">Priority Dashboard</h2>
          <div className="flex gap-4">
            <button 
              onClick={simulateIncomingEmail}
              className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-4 py-2 rounded-lg text-sm font-medium transition-colors"
            >
              Simulate Email
            </button>
          </div>
        </header>

        <div className="flex-1 p-8 overflow-y-auto space-y-8">
          {/* Stats */}
          <section className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <StatsCard label="Priority Emails" value={emails.filter(e => e.priority === EmailPriority.UTMOST).length} color="text-red-600" />
            <StatsCard label="Average Response" value="< 2s" color="text-blue-600" />
            <StatsCard label="Meetings Set" value={events.length} color="text-green-600" />
            <StatsCard label="Agent Success" value="98.2%" color="text-purple-600" />
          </section>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Email Feed */}
            <div className="lg:col-span-2 space-y-4">
              <h3 className="text-lg font-bold flex items-center gap-2">
                <ICONS.Mail className="w-5 h-5 text-slate-500" /> Recent Emails
              </h3>
              <div className="bg-white border rounded-xl overflow-hidden divide-y">
                {emails.length === 0 ? (
                  <div className="p-12 text-center text-slate-400">No emails in queue. Click "Simulate" to start.</div>
                ) : (
                  emails.map(email => (
                    <EmailItem 
                      key={email.id} 
                      email={email} 
                      onClick={() => setSelectedEmail(email)} 
                    />
                  ))
                )}
              </div>
            </div>

            {/* Agent Activity Log */}
            <div className="space-y-4">
              <h3 className="text-lg font-bold flex items-center gap-2">
                <ICONS.Zap className="w-5 h-5 text-yellow-500" /> Agent Logs
              </h3>
              <div className="bg-slate-900 rounded-xl p-4 h-[600px] overflow-y-auto shadow-xl">
                {logs.map(log => (
                  <div key={log.id} className="mb-4 text-xs font-mono group">
                    <div className="flex justify-between text-slate-500 mb-1">
                      <span>[{log.timestamp.toLocaleTimeString()}] {log.action}</span>
                    </div>
                    <div className={`
                      ${log.type === 'success' ? 'text-green-400' : ''}
                      ${log.type === 'critical' ? 'text-red-400 font-bold' : ''}
                      ${log.type === 'info' ? 'text-slate-300' : ''}
                      ${log.type === 'warning' ? 'text-yellow-400' : ''}
                    `}>
                      {log.details}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Calendar Section */}
          <section className="space-y-4">
            <h3 className="text-lg font-bold flex items-center gap-2">
              <ICONS.Calendar className="w-5 h-5 text-blue-500" /> Scheduled Follow-ups
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {events.map(event => (
                <div key={event.id} className="bg-white border p-4 rounded-xl shadow-sm hover:shadow-md transition-shadow">
                  <div className="text-xs font-bold text-blue-600 uppercase mb-2">{event.date}</div>
                  <div className="font-semibold text-slate-800 mb-1">{event.title}</div>
                  <div className="text-sm text-slate-500 flex items-center gap-1">
                    <ICONS.Mail className="w-3 h-3" /> {event.participant}
                  </div>
                </div>
              ))}
              {events.length === 0 && (
                <div className="col-span-full py-8 text-center text-slate-400 bg-slate-50 border border-dashed rounded-xl">
                  No upcoming meetings scheduled by agent yet.
                </div>
              )}
            </div>
          </section>
        </div>
      </main>

      {/* Detail Modal Overlay */}
      {selectedEmail && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto shadow-2xl animate-in fade-in zoom-in duration-200">
            <div className="p-6 border-b flex justify-between items-center bg-slate-50">
              <div className="flex items-center gap-4">
                <PriorityBadge priority={selectedEmail.priority} />
                <h3 className="text-xl font-bold">{selectedEmail.subject}</h3>
              </div>
              <button onClick={() => setSelectedEmail(null)} className="p-2 hover:bg-slate-200 rounded-full transition-colors">
                <span className="text-2xl">&times;</span>
              </button>
            </div>
            <div className="p-8 space-y-8 text-slate-800">
              <div className="grid grid-cols-2 gap-8">
                <div>
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Sender</h4>
                  <p className="font-medium">{selectedEmail.senderName}</p>
                  <p className="text-sm text-slate-500">{selectedEmail.from}</p>
                </div>
                <div>
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Business Profile</h4>
                  <p className="font-medium text-blue-600">{selectedEmail.detectedBusinessProfile || 'Analyzing...'}</p>
                </div>
              </div>

              <div>
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Original Message</h4>
                <div className="bg-slate-50 p-4 rounded-lg text-sm border whitespace-pre-wrap">
                  {selectedEmail.body}
                </div>
                {selectedEmail.hasAttachment && (
                  <div className="mt-2 flex items-center gap-2 text-sm text-blue-600 bg-blue-50 w-fit px-3 py-1 rounded-full">
                    <ICONS.File className="w-4 h-4" /> {selectedEmail.attachmentName}
                  </div>
                )}
              </div>

              {selectedEmail.summaryBullets && (
                <div className="border-t pt-8">
                  <h4 className="text-sm font-bold text-slate-900 mb-4 flex items-center gap-2">
                    <ICONS.Zap className="w-5 h-5 text-yellow-500" /> Agent-Generated Response Points
                  </h4>
                  <ul className="space-y-3">
                    {selectedEmail.summaryBullets.map((bullet, idx) => (
                      <li key={idx} className="flex gap-3 text-sm leading-relaxed">
                        <span className="text-blue-500 font-bold">•</span>
                        <span>{bullet}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-6 p-4 bg-green-50 border border-green-100 rounded-lg flex items-start gap-3">
                    <ICONS.Check className="text-green-600 w-5 h-5 shrink-0" />
                    <div className="text-xs text-green-700">
                      <strong>Automatic Action:</strong> Sent company brochure ({MY_COMPANY.brochureUrl}) and scheduled follow-up because sentiment was "{selectedEmail.sentiment}".
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const NavItem: React.FC<{ icon: React.ReactNode; label: string; active?: boolean; count?: number }> = ({ icon, label, active, count }) => (
  <button className={`w-full flex items-center justify-between p-3 rounded-lg text-sm font-medium transition-colors ${active ? 'bg-slate-800 text-white' : 'text-slate-400 hover:bg-slate-800 hover:text-white'}`}>
    <div className="flex items-center gap-3">
      {icon}
      <span>{label}</span>
    </div>
    {count !== undefined && count > 0 && (
      <span className="bg-blue-600 text-[10px] px-1.5 py-0.5 rounded-full text-white">{count}</span>
    )}
  </button>
);

const StatsCard: React.FC<{ label: string; value: string | number; color: string }> = ({ label, value, color }) => (
  <div className="bg-white border rounded-xl p-5 shadow-sm">
    <div className="text-slate-500 text-sm font-medium mb-1">{label}</div>
    <div className={`text-2xl font-bold ${color}`}>{value}</div>
  </div>
);

const EmailItem: React.FC<{ email: Email; onClick: () => void }> = ({ email, onClick }) => (
  <div 
    onClick={onClick}
    className="p-4 hover:bg-slate-50 transition-colors cursor-pointer flex items-center gap-6"
  >
    <div className="w-12 h-12 bg-slate-100 rounded-full flex items-center justify-center text-slate-400 shrink-0 font-bold">
      {email.senderName[0]}
    </div>
    <div className="flex-1 min-w-0">
      <div className="flex items-center gap-2 mb-1">
        <span className="font-bold text-slate-900 truncate">{email.senderName}</span>
        <PriorityBadge priority={email.priority} />
        {email.hasAttachment && <ICONS.File className="w-3 h-3 text-slate-400" />}
      </div>
      <div className="text-sm font-semibold text-slate-800 truncate mb-0.5">{email.subject}</div>
      <div className="text-sm text-slate-500 truncate line-clamp-1">{email.body}</div>
    </div>
    <div className="text-right shrink-0">
      <div className="text-xs font-medium text-slate-400 mb-1">
        {email.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
      </div>
      <div className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${email.status === 'processed' ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-600'}`}>
        {email.status}
      </div>
    </div>
  </div>
);

const PriorityBadge: React.FC<{ priority: EmailPriority }> = ({ priority }) => {
  const styles = {
    [EmailPriority.LOW]: 'bg-slate-100 text-slate-600',
    [EmailPriority.NORMAL]: 'bg-blue-50 text-blue-600',
    [EmailPriority.HIGH]: 'bg-orange-50 text-orange-600',
    [EmailPriority.UTMOST]: 'bg-red-100 text-red-600 border border-red-200 animate-pulse',
  };
  return (
    <span className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase tracking-wider ${styles[priority]}`}>
      {priority}
    </span>
  );
};

export default App;
