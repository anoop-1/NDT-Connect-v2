# NDT-Connect email campaigns on Amazon SES

Sends short, low-volume campaigns from AWS (us-east-2). Nothing touches the VPS or Odoo.
Everything deploys paused, and only `cli.py resume` starts a campaign.

| Part | Job |
|---|---|
| `src/sender.py` | Runs every 30 minutes, 9:00 to 15:30 Houston time on weekdays, and sends what is due |
| `src/events.py` | Applies bounces, complaints and unsubscribes from the SNS topic `ses-outreach-events` |
| `src/campaigns/*.json` | The emails. Changes go live only after another deploy |
| `cli.py` | Load a list, preview, test, resume, pause, stop one person |
| `template.yaml`, `deploy.sh` | The AWS stack `ndt-email-campaigns` |

## Rules the code enforces

- At most two follow-ups, at least 7 days apart. Both current campaigns use one follow-up.
- 20 emails a day across all campaigns (`DailyCap`), at most one copy of each email per person.
- One person is in one campaign only. Opted-out, bounced and complained addresses are never emailed again.
- A campaign pauses itself above 2% bounces or 0.08% complaints, the limits promised to AWS.
  Under 100 emails it pauses at the third bounce. An alert goes to the alert address.
- Every email carries the SES unsubscribe link and the company's postal address.

## Deploy

In AWS CloudShell, region us-east-2:

    ./deploy.sh info@atlantisndt.com            # lists the SES topic names
    ./deploy.sh info@atlantisndt.com <topic>
    pip install --user boto3
    export AWS_DEFAULT_REGION=us-east-2
    ./cli.py test us-providers --to you@example.com
    ./cli.py load us-providers us-providers.csv           # check only
    ./cli.py load us-providers us-providers.csv --apply
    ./cli.py resume us-providers --confirm-people <n>

After the first deploy, confirm the alert subscription from the email AWS sends, and check that the
event types printed at the end include BOUNCE, COMPLAINT and SUBSCRIPTION.

## Limits

- Replies go to info@ndt-connect.com and are not read automatically. When someone replies, run
  `./cli.py stop <address>` so they do not get the follow-up.
- Contact lists hold personal data. Keep them in `outreach/` (git-ignored), never in this folder.
- Do not load scraped lists. They break the AWS acceptable use policy and can close the SES account.

## Tests

    pip install boto3 "moto[dynamodb,sns]" pytest && pytest tests
