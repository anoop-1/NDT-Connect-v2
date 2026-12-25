# NDT-Connect email campaigns on Amazon SES

Sends short, low-volume campaigns from AWS (us-east-2). Nothing touches the VPS or Odoo.
Everything deploys paused, and only `cli.py resume` starts a campaign.

| Part | Job |
|---|---|
| `src/intake.py` | Runs at 8:00 Houston time on weekdays: adds new leads, stops people who replied |
| `src/signup.py` | The sign-up form on the free tools: confirmation email, then adds the company |
| `src/leads.py` | Who may be emailed: countries, maritime and scraped lists, inbox checks |
| `src/sender.py` | Runs every 30 minutes, 9:00 to 15:30 Houston time on weekdays, and sends what is due |
| `src/events.py` | Applies bounces, complaints and unsubscribes from the SNS topic `ses-outreach-events` |
| `src/campaigns/*.json` | The emails. Changes go live only after another deploy and a new `resume` |
| `cli.py` | Load a list, preview, test, resume, pause, stop one person |
| `template.yaml`, `deploy.sh` | The AWS stack `ndt-email-campaigns` |

## Rules the code enforces

- One email per person in any 10 days, across all campaigns. At most three follow-ups.
- `resume` approves the emails as they stand. The campaign then runs on its own and new leads join it.
  If the emails change, it pauses until someone runs `resume` again.
- 20 emails a day across all campaigns (`DailyCap`). Four emails a person means about 25 new leads a week.
- One person is in one campaign only. Opted-out, bounced and complained addresses are never emailed again.
- No maritime companies, no scraped or bought lists, and only countries listed in `src/leads.py`.
- A campaign pauses itself above 2% bounces or 0.08% complaints, the limits promised to AWS.
  Under 100 emails it pauses at the third bounce. An alert goes to the alert address.
- Every email carries the SES unsubscribe link and the company's postal address.

## Lead sources

- **Sign-up form:** `components/lead-tools/EmailSignup.tsx` on the free tools. Build the site with
  `NEXT_PUBLIC_EMAIL_SIGNUP_URL` set to the stack output `SignupUrl`; without it the form does not show.
  People join only after they click the link in a confirmation email.
- **Files:** upload a CSV to `s3://<LeadsBucket>/new/providers/`. Columns: `email, company, area, country`, and
  optionally `sector, tags, source, source_url, source_date, consent`. Canada needs `source_url` and `source_date`.
- **CRM (Odoo), read only:** store `{"url","db","user","key"}` as the SecureString parameter `/ndt-email/crm`.
  Only partners that look like inspection companies, and are not in a live deal, are taken. Check the first run's counts in the intake log.
- **Replies:** store `{"host","user","password"}` of the info@ndt-connect.com mailbox as `/ndt-email/replies`.
  Anyone who writes to it gets no more follow-ups.

A source without its parameter is simply off.

## Deploy

In AWS CloudShell, region us-east-2:

    ./deploy.sh info@atlantisndt.com            # lists the SES topic names
    ./deploy.sh info@atlantisndt.com <topic>
    pip install --user boto3
    export AWS_DEFAULT_REGION=us-east-2
    ./cli.py test providers --to you@example.com
    ./cli.py load providers providers.csv           # check only
    ./cli.py load providers providers.csv --apply
    ./cli.py resume providers --confirm-people <n>

After the first deploy, confirm the alert subscription from the email AWS sends, and check that the
event types printed at the end include BOUNCE, COMPLAINT and SUBSCRIPTION.

## Limits

- Until the reply mailbox is connected, run `./cli.py stop <address>` when someone replies.
- Contact lists hold personal data. Keep them in `outreach/` (git-ignored) or the leads bucket, never in this folder.
- Do not load scraped lists. They break the AWS acceptable use policy and can close the SES account.

## Tests

    pip install boto3 "moto[dynamodb,sns]" pytest && pytest tests
