import { useEffect, useRef, useState } from 'react';

const INITIAL_PROMPTS = [
  { id: 'about', label: 'About the Camp' },
  { id: 'projects', label: 'Reforestation Projects' },
  { id: 'choose-type', label: 'Choose Volunteer Type' },
  { id: 'process', label: 'How Applying Works' },
  { id: 'donations', label: 'Donation Options' },
];

export function CampChatbot({
  projects = [],
  contactPhone = '+94 77 777 1348',
  onOpenVolunteer,
  onOpenStatusLookup,
  onOpenDonate,
  onOpenContact,
  onNavigateSection,
}) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      sender: 'bot',
      text: 'Welcome to Rewild Sri Lanka. I can explain our mountain reforestation camp, help you pick the right volunteer application type, or guide you to donations.',
      options: INITIAL_PROMPTS,
    },
  ]);

  const scrollRef = useRef(null);

  useEffect(() => {
    if (open && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, open]);

  const pushReply = (userText, botReply) => {
    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, sender: 'user', text: userText },
      { id: `b-${Date.now() + 1}`, sender: 'bot', ...botReply },
    ]);
  };

  const buildBotReply = (intentOrText) => {
    const q = String(intentOrText || '').toLowerCase().trim();

    if (q === 'about' || q.includes('camp') || q.includes('where') || q.includes('stay')) {
      return {
        text:
          'Rewild Sri Lanka is a community mountain reforestation camp in Sri Lanka’s Central Highlands. Volunteers stay at our modest timber basecamp, share three fresh local meals a day, and work on native nurseries, mulching, and slope planting.',
        actions: [{ label: 'Read Camp Overview', onClick: () => onNavigateSection('#about') }],
        options: [
          { id: 'choose-type', label: 'Choose Volunteer Type' },
          { id: 'projects', label: 'See Mountain Sections' },
        ],
      };
    }

    if (q === 'projects' || q.includes('project') || q.includes('section') || q.includes('tree')) {
      const topNames = projects
        .slice(0, 4)
        .map((p) => `• ${p.name} (${p.status})`)
        .join('\n');
      return {
        text: `The mountain is managed as independent restoration sections:\n${topNames || '• Upper Ridge, Headwater Stream, Grassland Transition & Nursery'}`,
        actions: [{ label: 'View Projects Section', onClick: () => onNavigateSection('#projects') }],
        options: [
          { id: 'choose-type', label: 'Volunteer on a Section' },
          { id: 'donations', label: 'Support a Section' },
        ],
      };
    }

    if (q === 'choose-type' || q.includes('type') || q.includes('which') || q.includes('choose')) {
      return {
        text: 'Who will be joining the mountain camp? Choose an option below so I can recommend the right form:',
        options: [
          { id: 'type-individual', label: 'Just Me (Individual)' },
          { id: 'type-group', label: 'Friends / Small Group' },
          { id: 'type-school', label: 'School / University' },
          { id: 'type-org', label: 'Organization / Corporate' },
        ],
      };
    }

    if (q === 'type-individual' || q.includes('individual') || q.includes('solo')) {
      return {
        text:
          'Individual Volunteers typically stay 1–4 weeks (or longer), joining daily nursery and slope teams. No prior forestry experience is needed.',
        actions: [
          { label: 'Open Individual Application', onClick: () => onOpenVolunteer('Individual') },
        ],
        options: [{ id: 'process', label: 'How Applying Works' }, ...INITIAL_PROMPTS.slice(3)],
      };
    }

    if (q === 'type-group' || q.includes('group') || q.includes('friends')) {
      return {
        text:
          'Group Applications (4–20 participants) let you nominate one contact person, specify participant count, and coordinate shared arrival dates on a dedicated mountain section.',
        actions: [{ label: 'Open Group Application', onClick: () => onOpenVolunteer('Group') }],
        options: [{ id: 'process', label: 'How Applying Works' }],
      };
    }

    if (q === 'type-school' || q.includes('school') || q.includes('university') || q.includes('student')) {
      return {
        text:
          'School & University visits combine supervised tree planting with outdoor watershed and highland ecology sessions tailored for student groups.',
        actions: [
          {
            label: 'Open School Application',
            onClick: () => onOpenVolunteer('School / Educational Institution'),
          },
        ],
        options: [{ id: 'contact', label: 'Ask Coordinators About Dates' }],
      };
    }

    if (q === 'type-org' || q.includes('corporate') || q.includes('organization') || q.includes('company')) {
      return {
        text:
          'Corporate & Organization programs arrange structured team fieldwork days and optional section sponsorships with transparent progress tracking.',
        actions: [
          {
            label: 'Open Organization Application',
            onClick: () => onOpenVolunteer('Corporate & Community Teams'),
          },
        ],
        options: [{ id: 'donations', label: 'Donation Options' }],
      };
    }

    if (q === 'process' || q.includes('apply') || q.includes('status') || q.includes('how')) {
      return {
        text:
          '1) Pick Individual, Group, School, or Organization.\n2) Submit your dates and motivation to receive a Reference ID.\n3) Coordinators review your request and update status (New → Under Review → Approved), which you can check anytime or follow up on WhatsApp.',
        actions: [
          { label: 'Apply to Volunteer', onClick: () => onOpenVolunteer('Individual') },
          { label: 'Check Application Status', onClick: onOpenStatusLookup },
        ],
        options: INITIAL_PROMPTS.slice(0, 3),
      };
    }

    if (q === 'donations' || q.includes('donat') || q.includes('pay') || q.includes('lkr') || q.includes('usd') || q.includes('money')) {
      return {
        text:
          'Contributions fund wild seed propagation, hand tools, basecamp maintenance, volunteer meals, and seasonal sapling care. You can choose suggested or custom amounts in USD or LKR (One-Time now; Monthly support coming soon).',
        actions: [
          { label: 'Go to Donation Section', onClick: () => onNavigateSection('#donate') },
          {
            label: 'Open Contribution Form',
            onClick: () => onOpenDonate({ amount: 50, currency: 'USD', frequency: 'one-time' }),
          },
        ],
        options: INITIAL_PROMPTS.slice(0, 4),
      };
    }

    if (q === 'contact' || q.includes('whatsapp') || q.includes('contact') || q.includes('question')) {
      const digits = String(contactPhone).replace(/[^0-9]/g, '');
      return {
        text: `You can send an inquiry directly through our camp contact form or message our camp coordinator on WhatsApp (${contactPhone}).`,
        actions: [
          { label: 'Open Inquiry Form', onClick: onOpenContact },
          ...(digits
            ? [
                {
                  label: 'Chat on WhatsApp',
                  href: `https://wa.me/${digits}?text=${encodeURIComponent(
                    'Hello Rewild Sri Lanka! I have a question about volunteering or visiting the camp.'
                  )}`,
                },
              ]
            : []),
        ],
        options: INITIAL_PROMPTS,
      };
    }

    return {
      text:
        'I can help with camp details, reforestation sections, choosing between Individual / Group / School applications, checking application status, or donations. Pick a topic below:',
      options: INITIAL_PROMPTS,
    };
  };

  const handlePromptClick = (prompt) => {
    pushReply(prompt.label, buildBotReply(prompt.id));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed) return;
    setInput('');
    pushReply(trimmed, buildBotReply(trimmed));
  };

  return (
    <div className="chatbot-root" aria-live="polite">
      {open && (
        <section className="chatbot-window" aria-label="Rewild Sri Lanka Camp Guide">
          <header className="chatbot-header">
            <div>
              <strong>Rewild Camp Guide</strong>
              <small>Volunteer &amp; Donation Assistant</small>
            </div>
            <button
              type="button"
              className="chatbot-close"
              aria-label="Close camp guide"
              onClick={() => setOpen(false)}
            >
              ×
            </button>
          </header>

          <div className="chatbot-messages" ref={scrollRef}>
            {messages.map((msg) => (
              <div key={msg.id} className={`chat-msg ${msg.sender}`}>
                <p>{msg.text}</p>
                {msg.actions?.length > 0 && (
                  <div className="chat-actions">
                    {msg.actions.map((act) =>
                      act.href ? (
                        <a
                          key={act.label}
                          href={act.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn btn-accent btn-sm"
                        >
                          {act.label}
                        </a>
                      ) : (
                        <button
                          key={act.label}
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => {
                            act.onClick();
                            setOpen(false);
                          }}
                        >
                          {act.label}
                        </button>
                      )
                    )}
                  </div>
                )}
                {msg.options?.length > 0 && (
                  <div className="chat-chips">
                    {msg.options.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        className="chat-chip"
                        onClick={() => handlePromptClick(opt)}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>

          <form className="chatbot-input-row" onSubmit={handleSubmit}>
            <input
              type="text"
              placeholder="Ask about volunteering, schools, or donations..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
            />
            <button type="submit" className="btn btn-primary btn-sm">
              Send
            </button>
          </form>
        </section>
      )}

      <button
        type="button"
        className="chatbot-fab"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
      >
        {open ? 'Close Guide' : 'Ask Camp Guide'}
      </button>
    </div>
  );
}

