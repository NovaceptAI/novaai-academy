# Automatic registration alerts — setup pending

Requested recipient: the academy owner at `+919650760614`.

Status: not connected or sending. The owner still needs to identify or set up
a WhatsApp Business API provider. The existing website WhatsApp links only open
chats; they do not send automatic notifications.

## Proposed notification template

Name: `academy_registration_alert` (subject to provider/WhatsApp approval).

```text
New NovaAI Academy enquiry

Name: {{1}}
WhatsApp: {{2}}
Student's class: {{3}}
Orientation preference: {{4}}
Reference: {{5}}

View and follow up: https://academy.novaceptai.com/admin
```

Variables come from a successfully saved registration: `contact`, `phone`,
`level`, `attendance`, `reference`. An alert goes to the academy owner only,
not the registering parent or student.

## Integration requirements

- Identify the provider and its registered sending number. The academy number
  above is the receiving number; confirm the sending configuration with the provider.
- Obtain an approved notification template and server-side credentials through
  a private configuration file, never browser code or Git.
- Save the registration before attempting notification. Keep delivery state
  separately and retry transient failures without asking the visitor to register again.
- Use a durable queue keyed by registration reference; avoid resending accepted
  requests during ordinary retries. An API acceptance is not proof of delivery;
  provider delivery callbacks are needed to report delivered/failed accurately.
- Check new enquiries in the dashboard while setup is pending. Do not send a
  backlog of previous registrations automatically when enabling the integration.
- Validate with synthetic data and mocked requests before an owner-number test.

Provider-specific implementation and production activation await the provider
selection and account setup. No credentials, templates or paid accounts have
been created, and no messages have been sent.

References: [Twilio's official WhatsApp overview](https://www.twilio.com/docs/whatsapp/api)
explains business-initiated template messages; [Meta's official Cloud API collection](https://www.postman.com/meta/whatsapp-business-platform/documentation/wlk6lh4/whatsapp-cloud-api)
documents sending and message status callbacks.
