# Google Apps Scripts

Collection of Google Apps Script automations.

## Scripts

### contract-generator-hubspot.gs
HubSpot CRM Card that generates contracts (Google Docs) directly from a Deal.

**Features:**
- Renders as a CRM Card inside HubSpot
- Supports multiple contract templates (Angebot, NDA, eSourcing, Search Agent)
- Pulls Deal, Contact, and Company data from HubSpot in parallel
- Lets you select the right contact when multiple are associated to a deal
- Fills a Google Docs template with placeholders and saves to Google Drive
- Writes a note back to the HubSpot Deal after generation
- Missing fields can be filled in and optionally saved back to HubSpot

**Setup:**
1. Copy the script into a new Google Apps Script project
2. In Project Settings → Script Properties, add:
   - `HUBSPOT_TOKEN` — your HubSpot Private App token
3. Update `CONFIG.OUTPUT_FOLDER_ID` with your Google Drive folder ID
4. Update `TEMPLATES` with your Google Docs template IDs
5. Deploy as a Web App and register the URL as a HubSpot CRM Card
