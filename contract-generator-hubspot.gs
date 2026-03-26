// ============================================================
// HubSpot Vertragsgenerator — v4
// Single-Page, Parallel-Fetching, Client-Side Caching
// ============================================================

// ===================== KONFIGURATION ========================

const CONFIG = {
  HUBSPOT_TOKEN: PropertiesService.getScriptProperties().getProperty("HUBSPOT_TOKEN"),
  OUTPUT_FOLDER_ID: "1zAluCXCBDfzOWK3uzZfheBGNJhw6AYjB",
  API_BASE: "https://api.hubapi.com",
};

// ===================== VERTRAGSVORLAGEN =====================

const TEMPLATES = {
  angebot: {
    name: "TEST Vertrag",
    description: "Test Standard-Angebot für Alpas Software as a Service",
    templateId: "1Wq0j0weMoVUrZr9_QQ3qnPNalXY-WhG4dVmLy6TgXAk",
    requiredFields: {
      deal: ["amount", "alpas_product_need", "contract_duration", "tier", "closedate"],
      contact: ["anrede", "firstname", "lastname"],
      company: ["name", "address", "zip", "city", "country"],
    },
    contactSelect: true, // Kontaktauswahl aktivieren
  },

  nda: {
    name: "NDA mit einem Kontakt",
    description: "Beidseitige Geheimhaltungsvereinbarung",
    templateId: "1vHxLDTgSsJruVmN7n9_xEP5hP2VWYKln",
    requiredFields: {
      deal: ["dealname"],
      contact: ["firstname", "lastname", "email"],
      company: ["name", "address", "city", "zip"],
    },
    contactSelect: true,
  },

  esourcing_jahresvertrag: {
    name: "eSourcing Jahresvertrag",
    description: "Jahresvertrag für eSourcing mit anpassbarem Zeitraum",
    templateId: "1iW6CUMZ0wvHBiNWnq3pY58esg87UqZfJnrH3nHZaZN8",
    requiredFields: {
      deal: ["dealname", "amount", "contract_start_date", "number_of_users"],
      contact: ["firstname", "lastname", "email", "jobtitle"],
      company: ["name", "address", "city", "zip", "country", "local_court_city", "local_court_department", "hrx_number"],
    },
    contactSelect: true,
  },

  esourcing_demo: {
    name: "eSourcing Demo",
    description: "eSourcing Demo für 6000€",
    templateId: "1t9EWJYI0-v5IJW2gGbj5YTlwEkXUudqgLdrmcJubCwU",
    requiredFields: {
      deal: ["dealname", "amount", "closedate", "geographie", "product_searched", "offer_number"],
      contact: ["firstname", "lastname", "anrede"],
      company: ["name", "address", "city", "zip", "country"],
    },
    fieldDefaults: {
      geographie: "not specified yet",
      product_searched: "not specified yet",
    },
    contactSelect: true,
  },

  searchagent_jahresvertrag: {
    name: "Search Agent Jahresvertrag",
    description: "Jahresvertrag für Search Agent mit anpassbarem Zeitraum, Usern, Token, usw.",
    templateId: "1mCHFCsEypL58X19OGGtMjwCmzPk-bMsgSBykqVx8Vrc",
    requiredFields: {
      deal: ["dealname", "amount", "contract_start_date", "number_of_users", "number_of_credits", "base_fee", "usage_fee"],
      contact: ["firstname", "lastname", "email", "jobtitle"],
      company: ["name", "city", "country", "local_court_city", "local_court_department", "hrx_number"],
    },
    contactSelect: true,
  },
};

// ===================== FELD-LABELS =========================

const FIELD_LABELS = {
  dealname: "Deal-Name",
  amount: "Gesamtbetrag (€)",
  closedate: "Gültig bis (Datum)",
  alpas_product_need: "Alpas Produkt",
  contract_duration: "Vertragslaufzeit (Monate)",
  tier: "Subscription Tier",
  number_of_users: "Anzahl Nutzer",
  number_of_searches: "Anzahl Suchen",
  dealstage: "Deal-Phase",
  description: "Beschreibung",
  pipeline: "Pipeline",
  deal_currency_code: "Währung",
  anrede: "Anrede (Herr/Frau)",
  firstname: "Vorname",
  lastname: "Nachname",
  email: "E-Mail",
  phone: "Telefon",
  jobtitle: "Jobtitel",
  salutation: "Anrede",
  name: "Firmenname",
  address: "Straße & Hausnummer",
  zip: "PLZ",
  city: "Stadt",
  country: "Land",
  domain: "Website",
  state: "Bundesland",
  industry: "Branche",
  annualrevenue: "Jahresumsatz",
  numberofemployees: "Mitarbeiteranzahl",
  geographie: "Geographie / Region",
  product_searched: "Gesuchtes Produkt",
  offer_number: "Angebotsnummer",
  local_court_city: "Amtsgericht Stadt",
  local_court_department: "Amtsgericht Abteilung / HRB",
  hrx_number: "Handelsregisternummer (HRB/HRA)",
  contract_start_date: "Vertragsbeginn (Datum)",
  number_of_credits: "Anzahl Credits",
  base_fee: "Grundgebühr (€)",
  usage_fee: "Nutzungsgebühr (€)",
};

// ===================== WEB APP ROUTING ======================

function doGet(e) {
  const action = e?.parameter?.action || "card";

  switch (action) {
    case "card":
      return serveCrmCard(e);
    case "form":
      return serveFormPage(e);
    case "check":
      return serveCheckData(e);
    case "contacts":
      return serveContacts(e);
    case "alldata":
      return serveAllData(e);
    case "generate":
      return serveGenerate(e);
    case "update":
      return serveUpdate(e);
    default:
      return jsonResponse({ error: "Unbekannte Aktion: " + action });
  }
}

function doPost(e) {
  try {
    const body = JSON.parse(e?.postData?.contents || "{}");
    const action = body.action || e?.parameter?.action;
    if (action === "generate") {
      const result = generateContract(body.dealId, body.template, body.overrides || {}, body.contactId);
      return jsonResponse({ success: true, ...result });
    }
    if (action === "update") {
      updateHubSpotFields(body.dealId, body.updates);
      return jsonResponse({ success: true });
    }
    return jsonResponse({ error: "Unbekannte Aktion" });
  } catch (error) {
    return jsonResponse({ success: false, error: error.message });
  }
}

// ===================== CRM CARD API =========================

function serveCrmCard(e) {
  const dealId = e?.parameter?.associatedObjectId || e?.parameter?.dealId;
  const webAppUrl = ScriptApp.getService().getUrl();

  if (!dealId) {
    return jsonResponse({
      results: [{
        objectId: 1,
        title: "⚠️ Keine Deal-ID",
        properties: [{ label: "Fehler", dataType: "STRING", value: "Deal-ID nicht gefunden" }],
      }],
    });
  }

  const actions = [];
  for (const [key, template] of Object.entries(TEMPLATES)) {
    actions.push({
      type: "IFRAME",
      width: "REGULAR",
      height: "TALL",
      uri: `${webAppUrl}?action=form&dealId=${dealId}&template=${key}`,
      label: template.name,
    });
  }

  return jsonResponse({
    results: [{
      objectId: dealId,
      title: "Vertrag erstellen",
      properties: [{
        label: "Vorlagen",
        dataType: "STRING",
        value: `${Object.keys(TEMPLATES).length} Vertragsarten verfügbar`,
      }],
      actions: actions,
    }],
  });
}

// ===================== CONTACTS API =========================

/**
 * Gibt alle assoziierten Kontakte eines Deals zurück.
 * Prüft Deal-Kontakte UND Company-Kontakte.
 */
function serveContacts(e) {
  const dealId = e?.parameter?.dealId;
  if (!dealId) return jsonResponse({ error: "dealId erforderlich" });

  try {
    const contacts = getAllAssociatedContacts(dealId);
    return jsonResponse({ success: true, contacts: contacts });
  } catch (error) {
    return jsonResponse({ success: false, error: error.message });
  }
}

/**
 * Sammelt alle Kontakte die mit dem Deal ODER der Firma verknüpft sind.
 * Dedupliziert nach Kontakt-ID.
 */
function getAllAssociatedContacts(dealId) {
  const contactIds = new Set();
  const contacts = [];

  // 1. Kontakte direkt am Deal
  try {
    const dealContacts = hubspotRequest(`/crm/v3/objects/deals/${dealId}/associations/contacts`);
    if (dealContacts.results) {
      dealContacts.results.forEach(r => contactIds.add(r.id));
    }
  } catch (e) {
    Logger.log("Keine Deal-Kontakte: " + e.message);
  }

  // 2. Kontakte über die Firma
  try {
    const dealCompanies = hubspotRequest(`/crm/v3/objects/deals/${dealId}/associations/companies`);
    if (dealCompanies.results) {
      for (const comp of dealCompanies.results) {
        try {
          const compContacts = hubspotRequest(`/crm/v3/objects/companies/${comp.id}/associations/contacts`);
          if (compContacts.results) {
            compContacts.results.forEach(r => contactIds.add(r.id));
          }
        } catch (e2) {
          Logger.log("Keine Company-Kontakte für " + comp.id);
        }
      }
    }
  } catch (e) {
    Logger.log("Keine Deal-Companies: " + e.message);
  }

  // 3. Kontaktdaten laden
  const contactProps = getAllProperties("contact").join(",");
  for (const id of contactIds) {
    try {
      const data = hubspotRequest(`/crm/v3/objects/contacts/${id}?properties=${contactProps}`);
      contacts.push({
        id: id,
        firstname: data.properties?.firstname || "",
        lastname: data.properties?.lastname || "",
        email: data.properties?.email || "",
        jobtitle: data.properties?.jobtitle || "",
        phone: data.properties?.phone || "",
        anrede: data.properties?.anrede || "",
      });
    } catch (e) {
      Logger.log("Kontakt " + id + " nicht ladbar: " + e.message);
    }
  }

  return contacts;
}

// ===================== ALL DATA API (parallel fetch) =========

/**
 * Lädt Deal + alle Kontakte + Firma in parallelen HTTP-Anfragen.
 * Deutlich schneller als sequenzielle Einzelanfragen.
 */
function serveAllData(e) {
  const dealId = e?.parameter?.dealId;
  if (!dealId) return jsonResponse({ error: "dealId erforderlich" });

  try {
    const headers = { Authorization: "Bearer " + CONFIG.HUBSPOT_TOKEN, "Content-Type": "application/json" };
    const dealProps = getAllProperties("deal").join(",");
    const contactProps = getAllProperties("contact").join(",");
    const companyProps = getAllProperties("company").join(",");

    // Phase 1: Deal + Assoziationen parallel
    const p1 = UrlFetchApp.fetchAll([
      { url: `${CONFIG.API_BASE}/crm/v3/objects/deals/${dealId}?properties=${dealProps}`, headers, muteHttpExceptions: true },
      { url: `${CONFIG.API_BASE}/crm/v3/objects/deals/${dealId}/associations/contacts`, headers, muteHttpExceptions: true },
      { url: `${CONFIG.API_BASE}/crm/v3/objects/deals/${dealId}/associations/companies`, headers, muteHttpExceptions: true },
    ]);

    const deal = JSON.parse(p1[0].getContentText());
    const contactAssoc = JSON.parse(p1[1].getContentText());
    const companyAssoc = JSON.parse(p1[2].getContentText());

    const contactIds = new Set((contactAssoc.results || []).map(r => r.id));
    const companyId = companyAssoc.results?.[0]?.id || null;

    // Phase 2: Firma + Firma-Kontakte parallel
    let company = { properties: {}, id: null };
    if (companyId) {
      const p2 = UrlFetchApp.fetchAll([
        { url: `${CONFIG.API_BASE}/crm/v3/objects/companies/${companyId}?properties=${companyProps}`, headers, muteHttpExceptions: true },
        { url: `${CONFIG.API_BASE}/crm/v3/objects/companies/${companyId}/associations/contacts`, headers, muteHttpExceptions: true },
      ]);
      company = JSON.parse(p2[0].getContentText());
      company.id = companyId;
      const ccAssoc = JSON.parse(p2[1].getContentText());
      (ccAssoc.results || []).forEach(r => contactIds.add(r.id));
    }

    // Phase 3: Alle Kontakte parallel
    const ids = [...contactIds];
    let contacts = [];
    if (ids.length > 0) {
      const p3 = UrlFetchApp.fetchAll(ids.map(id => ({
        url: `${CONFIG.API_BASE}/crm/v3/objects/contacts/${id}?properties=${contactProps}`,
        headers,
        muteHttpExceptions: true,
      })));
      contacts = p3.filter(r => r.getResponseCode() === 200).map(r => JSON.parse(r.getContentText()));
    }

    return jsonResponse({ success: true, deal, contacts, company, companyId });
  } catch (err) {
    return jsonResponse({ success: false, error: err.message });
  }
}

// ===================== FORMULAR-SEITE =======================

function serveFormPage(e) {
  const dealId = e?.parameter?.dealId;
  const templateKey = e?.parameter?.template || "";
  const webAppUrl = ScriptApp.getService().getUrl();
  const html = getAppHtml(webAppUrl, dealId, templateKey);
  return HtmlService.createHtmlOutput(html)
    .setTitle("Vertrag erstellen")
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function serveCheckData(e) {
  const dealId = e?.parameter?.dealId;
  const templateKey = e?.parameter?.template;
  const contactId = e?.parameter?.contactId; // optional: gewählter Kontakt

  if (!dealId || !templateKey) {
    return jsonResponse({ error: "dealId und template sind erforderlich" });
  }

  const template = TEMPLATES[templateKey];
  if (!template) {
    return jsonResponse({ error: "Unbekannte Vorlage: " + templateKey });
  }

  const deal = fetchDealData(dealId);

  // Kontakt: entweder der gewählte oder der erste assoziierte
  let usedContactId = contactId || getAssociatedId(dealId, "contacts");
  const contact = usedContactId ? fetchContactData(usedContactId) : { properties: {} };

  const companyId = getAssociatedId(dealId, "companies");
  const company = companyId ? fetchCompanyData(companyId) : { properties: {} };

  const missing = findMissingFields(template, deal, contact, company);

  const summary = {
    deal: deal.properties.dealname || "—",
    contact: [contact.properties?.firstname, contact.properties?.lastname].filter(Boolean).join(" ") || "Kein Kontakt verknüpft",
    company: company.properties?.name || "Keine Firma verknüpft",
    amount: deal.properties?.amount ? formatCurrency(deal.properties.amount) : "—",
  };

  return jsonResponse({
    success: true,
    summary: summary,
    missingFields: missing,
    allDataPresent: missing.length === 0,
    contactId: usedContactId,
    companyId: companyId,
  });
}

function serveGenerate(e) {
  const dealId = e?.parameter?.dealId;
  const templateKey = e?.parameter?.template;
  const contactId = e?.parameter?.contactId;

  const overrides = {};
  for (const [key, value] of Object.entries(e?.parameter || {})) {
    if (key.startsWith("override_")) {
      overrides[key.replace("override_", "")] = value;
    }
  }

  try {
    const result = generateContract(dealId, templateKey, overrides, contactId);
    return jsonResponse({ success: true, ...result });
  } catch (error) {
    return jsonResponse({ success: false, error: error.message });
  }
}

function serveUpdate(e) {
  const dealId = e?.parameter?.dealId;
  const contactId = e?.parameter?.contactId;
  const companyId = e?.parameter?.companyId;

  try {
    const updates = {};
    for (const [key, value] of Object.entries(e?.parameter || {})) {
      if (key.startsWith("update_")) {
        updates[key.replace("update_", "")] = value;
      }
    }

    if (dealId) {
      const dealUpdates = {};
      for (const field of getAllProperties("deal")) {
        if (updates[`deal_${field}`] !== undefined) dealUpdates[field] = updates[`deal_${field}`];
      }
      if (Object.keys(dealUpdates).length > 0) hubspotPatch(`/crm/v3/objects/deals/${dealId}`, dealUpdates);
    }

    if (contactId) {
      const contactUpdates = {};
      for (const field of getAllProperties("contact")) {
        if (updates[`contact_${field}`] !== undefined) contactUpdates[field] = updates[`contact_${field}`];
      }
      if (Object.keys(contactUpdates).length > 0) hubspotPatch(`/crm/v3/objects/contacts/${contactId}`, contactUpdates);
    }

    if (companyId) {
      const companyUpdates = {};
      for (const field of getAllProperties("company")) {
        if (updates[`company_${field}`] !== undefined) companyUpdates[field] = updates[`company_${field}`];
      }
      if (Object.keys(companyUpdates).length > 0) hubspotPatch(`/crm/v3/objects/companies/${companyId}`, companyUpdates);
    }

    return jsonResponse({ success: true });
  } catch (error) {
    return jsonResponse({ success: false, error: error.message });
  }
}

// ===================== HAUPTLOGIK ============================

function generateContract(dealId, templateKey, overrides = {}, selectedContactId) {
  const template = TEMPLATES[templateKey];
  if (!template) throw new Error("Unbekannte Vorlage: " + templateKey);

  Logger.log(`Generiere ${template.name} für Deal ${dealId}`);

  const deal = fetchDealData(dealId);

  // Gewählten Kontakt verwenden oder Fallback auf ersten assoziierten
  const contactId = selectedContactId || getAssociatedId(dealId, "contacts");
  const companyId = getAssociatedId(dealId, "companies");
  const contact = contactId ? fetchContactData(contactId) : { properties: {} };
  const company = companyId ? fetchCompanyData(companyId) : { properties: {} };

  const placeholders = buildPlaceholderMap(deal, contact, company, overrides);

  const dealName = overrides["deal_dealname"] || deal.properties.dealname || "Vertrag";
  const docUrl = fillTemplate(template.templateId, placeholders, `${template.name} - ${dealName}`);
  logContractNote(dealId, companyId, docUrl);

  return {
    dealName: dealName,
    contactName: [
      overrides["contact_firstname"] || contact.properties?.firstname,
      overrides["contact_lastname"] || contact.properties?.lastname,
    ].filter(Boolean).join(" ") || "—",
    companyName: overrides["company_name"] || company.properties?.name || "—",
    templateName: template.name,
    docUrl: docUrl,
  };
}

// ===================== VALIDIERUNG ===========================

function findMissingFields(template, deal, contact, company) {
  const missing = [];
  const check = (objectType, fields, data) => {
    for (const field of fields || []) {
      const value = data.properties?.[field];
      if (!value || String(value).trim() === "") {
        missing.push({
          key: `${objectType}_${field}`,
          field: field,
          label: FIELD_LABELS[field] || field,
          objectType: objectType,
          objectLabel: objectType === "deal" ? "Deal" : objectType === "contact" ? "Kontakt" : "Firma",
        });
      }
    }
  };
  check("deal", template.requiredFields.deal, deal);
  check("contact", template.requiredFields.contact, contact);
  check("company", template.requiredFields.company, company);
  return missing;
}

// ===================== HUBSPOT API ===========================

function fetchDealData(dealId) {
  const allProps = getAllProperties("deal").join(",");
  return hubspotRequest(`/crm/v3/objects/deals/${dealId}?properties=${allProps}`);
}

function fetchContactData(contactId) {
  const allProps = getAllProperties("contact").join(",");
  return hubspotRequest(`/crm/v3/objects/contacts/${contactId}?properties=${allProps}`);
}

function fetchCompanyData(companyId) {
  const allProps = getAllProperties("company").join(",");
  return hubspotRequest(`/crm/v3/objects/companies/${companyId}?properties=${allProps}`);
}

function getAssociatedId(dealId, objectType) {
  try {
    const data = hubspotRequest(`/crm/v3/objects/deals/${dealId}/associations/${objectType}`);
    return data.results?.[0]?.id || null;
  } catch (e) {
    Logger.log(`Keine ${objectType}-Assoziation: ${e.message}`);
    return null;
  }
}

function hubspotRequest(path) {
  const url = CONFIG.API_BASE + path;
  const response = UrlFetchApp.fetch(url, {
    method: "get",
    headers: { Authorization: "Bearer " + CONFIG.HUBSPOT_TOKEN, "Content-Type": "application/json" },
    muteHttpExceptions: true,
  });
  if (response.getResponseCode() !== 200) {
    throw new Error(`HubSpot API (${response.getResponseCode()}): ${response.getContentText()}`);
  }
  return JSON.parse(response.getContentText());
}

function hubspotPatch(path, properties) {
  const url = CONFIG.API_BASE + path;
  const response = UrlFetchApp.fetch(url, {
    method: "patch",
    headers: { Authorization: "Bearer " + CONFIG.HUBSPOT_TOKEN, "Content-Type": "application/json" },
    payload: JSON.stringify({ properties: properties }),
    muteHttpExceptions: true,
  });
  if (response.getResponseCode() !== 200) {
    throw new Error(`HubSpot PATCH (${response.getResponseCode()}): ${response.getContentText()}`);
  }
  return JSON.parse(response.getContentText());
}

function logContractNote(dealId, companyId, docUrl) {
  const body = `Vertrag erstellt\nLink: ${docUrl}\nErstellt am: ${formatDate(new Date())}`;
  const payload = JSON.stringify({
    engagement: { active: true, type: "NOTE" },
    associations: {
      dealIds: dealId ? [parseInt(dealId)] : [],
      companyIds: companyId ? [parseInt(companyId)] : [],
      contactIds: [], ownerIds: [], ticketIds: [],
    },
    metadata: { body },
  });
  UrlFetchApp.fetch("https://api.hubapi.com/engagements/v1/engagements", {
    method: "post",
    headers: { Authorization: "Bearer " + CONFIG.HUBSPOT_TOKEN, "Content-Type": "application/json" },
    payload,
    muteHttpExceptions: true,
  });
}

function getAllProperties(objectType) {
  const props = new Set();
  for (const template of Object.values(TEMPLATES)) {
    const fields = template.requiredFields[objectType] || [];
    fields.forEach((f) => props.add(f));
  }
  const defaults = {
    deal: ["dealname", "amount", "closedate", "dealstage", "pipeline", "description", "deal_currency_code"],
    contact: ["firstname", "lastname", "email", "phone", "address", "city", "zip", "country", "jobtitle", "salutation", "anrede"],
    company: ["name", "domain", "phone", "address", "city", "zip", "state", "country", "industry", "local_court_city", "local_court_department", "hrx_number"],
  };
  (defaults[objectType] || []).forEach((f) => props.add(f));
  return [...props];
}

// ===================== TEMPLATE VERARBEITUNG =================

function buildPlaceholderMap(deal, contact, company, overrides = {}) {
  const placeholders = {};

  const addProps = (prefix, props) => {
    for (const [key, value] of Object.entries(props || {})) {
      const overrideKey = `${prefix}_${key}`;
      placeholders[`{{${overrideKey}}}`] = overrides[overrideKey] || formatValue(key, value) || "";
    }
  };

  addProps("deal", deal.properties);
  addProps("contact", contact.properties);
  addProps("company", company.properties);

  for (const [key, value] of Object.entries(overrides)) {
    const placeholder = `{{${key}}}`;
    if (!placeholders[placeholder]) placeholders[placeholder] = value;
  }

  placeholders["{{date_today}}"] = formatDate(new Date());
  placeholders["{{date_today_long}}"] = formatDateLong(new Date());

  // Alias: deal_validuntil → closedate
  placeholders["{{deal_validuntil}}"] = placeholders["{{deal_closedate}}"] || "";

  const fullName = [
    overrides["contact_salutation"] || contact.properties?.salutation,
    overrides["contact_firstname"] || contact.properties?.firstname,
    overrides["contact_lastname"] || contact.properties?.lastname,
  ].filter(Boolean).join(" ");
  placeholders["{{contact_fullname}}"] = fullName;

  const companyAddress = [
    overrides["company_address"] || company.properties?.address,
    [(overrides["company_zip"] || company.properties?.zip), (overrides["company_city"] || company.properties?.city)].filter(Boolean).join(" "),
    overrides["company_country"] || company.properties?.country,
  ].filter(Boolean).join(", ");
  placeholders["{{company_full_address}}"] = companyAddress;

  // Berechnete Felder: MwSt 19% und Bruttobetrag
  const rawAmount = parseFloat(overrides["deal_amount"] || deal.properties?.amount || 0);
  if (rawAmount > 0) {
    const vat = rawAmount * 0.19;
    const total = rawAmount + vat;
    const fmt = (n) => n.toFixed(2).replace(".", ",") + " €";
    placeholders["{{deal_mwst_19}}"] = fmt(vat);
    placeholders["{{deal_total_brutto}}"] = fmt(total);
    // Alias-Namen wie im eSourcing-Demo-Template
    placeholders["{{am.0,19}}"] = fmt(vat);
    placeholders["{{total}}"] = fmt(total);
  }

  return placeholders;
}

function fillTemplate(templateId, placeholders, fileName) {
  const templateFile = DriveApp.getFileById(templateId);
  const outputFolder = DriveApp.getFolderById(CONFIG.OUTPUT_FOLDER_ID);
  const fullName = `${fileName} - ${formatDate(new Date())}`;
  const newFile = templateFile.makeCopy(fullName, outputFolder);

  const doc = DocumentApp.openById(newFile.getId());
  const body = doc.getBody();

  for (const [placeholder, value] of Object.entries(placeholders)) {
    body.replaceText(escapeRegex(placeholder), value || "");
  }

  const header = doc.getHeader();
  if (header) {
    for (const [ph, val] of Object.entries(placeholders)) {
      header.replaceText(escapeRegex(ph), val || "");
    }
  }

  const footer = doc.getFooter();
  if (footer) {
    for (const [ph, val] of Object.entries(placeholders)) {
      footer.replaceText(escapeRegex(ph), val || "");
    }
  }

  doc.saveAndClose();
  return newFile.getUrl();
}

// ===================== HILFSFUNKTIONEN =======================

function formatValue(key, value) {
  if (value === null || value === undefined) return "";
  if (key.includes("date") || key.includes("datum")) {
    try { return formatDate(new Date(value)); } catch (e) { return String(value); }
  }
  if (key === "amount" || key === "annualrevenue" || key.includes("betrag") || key.includes("preis")) {
    const num = parseFloat(value);
    if (!isNaN(num)) return num.toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  return String(value);
}

function formatCurrency(value) {
  const num = parseFloat(value);
  if (isNaN(num)) return value;
  return num.toLocaleString("de-DE", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " €";
}

function formatDate(date) {
  return `${String(date.getDate()).padStart(2, "0")}.${String(date.getMonth() + 1).padStart(2, "0")}.${date.getFullYear()}`;
}

function formatDateLong(date) {
  const months = ["Januar","Februar","März","April","Mai","Juni","Juli","August","September","Oktober","November","Dezember"];
  return `${date.getDate()}. ${months[date.getMonth()]} ${date.getFullYear()}`;
}

function escapeRegex(s) {
  return s.replace(/[{}()|[\]\\.*+?^$]/g, "\\$&");
}

function jsonResponse(data) {
  return ContentService.createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}

// ===================== HTML: APP (Single Page) ===============

function getAppHtml(webAppUrl, dealId, initialTemplate) {
  // Templates für Client serialisieren
  const clientTemplates = JSON.stringify(
    Object.fromEntries(
      Object.entries(TEMPLATES).map(([key, t]) => [key, {
        name: t.name,
        description: t.description || "",
        disabled: t.templateId === "XX",
        requiredFields: t.requiredFields,
        fieldDefaults: t.fieldDefaults || {},
        isDemo: key === "esourcing_demo",
      }])
    )
  );
  const clientLabels = JSON.stringify(FIELD_LABELS);

  // Template-Karten für Auswahl-Ansicht
  let cardsHtml = "";
  for (const [key, tmpl] of Object.entries(TEMPLATES)) {
    const badge = tmpl.templateId === "XX"
      ? '<span class="badge badge-wip">In Arbeit</span>'
      : '<span class="badge badge-ready">Bereit</span>';
    const disabled = tmpl.templateId === "XX" ? "disabled" : "";
    cardsHtml += `
      <button class="template-card ${disabled}" ${disabled} onclick="selectTemplate('${key}')">
        <div class="card-top"><span class="card-title">${tmpl.name}</span>${badge}</div>
        <span class="card-desc">${tmpl.description || ""}</span>
      </button>`;
  }

  return `<!DOCTYPE html>
<html lang="de">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Vertrag erstellen</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; background: #f5f8fa; color: #33475b; line-height: 1.5; padding: 24px; }
    .container { max-width: 560px; margin: 0 auto; }
    .hidden { display: none !important; }

    /* Auswahl */
    .header { background: #fff; border-radius: 8px; padding: 20px 24px; border: 1px solid #cbd6e2; margin-bottom: 20px; }
    .header h1 { font-size: 20px; color: #33475b; margin-bottom: 4px; }
    .header p { font-size: 13px; color: #7c98b6; }
    .template-card { display: block; width: 100%; text-align: left; background: #fff; border: 1px solid #cbd6e2; border-radius: 8px; padding: 16px 20px; margin-bottom: 10px; cursor: pointer; transition: border-color 0.15s, box-shadow 0.15s; font-family: inherit; font-size: 14px; color: #33475b; }
    .template-card:hover:not([disabled]) { border-color: #0091ae; box-shadow: 0 2px 8px rgba(0,145,174,0.12); }
    .template-card[disabled] { opacity: 0.5; cursor: not-allowed; }
    .card-top { display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px; }
    .card-title { font-weight: 600; font-size: 15px; }
    .card-desc { font-size: 13px; color: #7c98b6; }
    .badge { font-size: 11px; font-weight: 600; padding: 2px 8px; border-radius: 3px; }
    .badge-ready { background: #e8f7f0; color: #00875a; }
    .badge-wip { background: #fef0e5; color: #c87520; }

    /* Formular */
    .back-link { display: inline-block; font-size: 13px; color: #0091ae; text-decoration: none; margin-bottom: 12px; cursor: pointer; background: none; border: none; font-family: inherit; padding: 0; }
    .back-link:hover { text-decoration: underline; }

    .contact-section { background: #fff; border-radius: 8px; padding: 20px 24px; border: 1px solid #cbd6e2; margin-bottom: 16px; }
    .contact-section h2 { font-size: 16px; color: #33475b; margin-bottom: 4px; }
    .contact-hint { font-size: 13px; color: #7c98b6; margin-bottom: 14px; }
    .contact-option { display: flex; align-items: center; gap: 12px; padding: 10px 14px; border: 1px solid #cbd6e2; border-radius: 6px; margin-bottom: 8px; cursor: pointer; transition: border-color 0.15s, background 0.15s; }
    .contact-option:hover { border-color: #0091ae; background: #f0f9fb; }
    .contact-option.selected { border-color: #0091ae; background: #e5f5f8; }
    .contact-option input[type="radio"] { width: 16px; height: 16px; accent-color: #0091ae; flex-shrink: 0; }
    .contact-info { flex: 1; }
    .contact-name { font-weight: 600; font-size: 14px; }
    .contact-detail { font-size: 12px; color: #7c98b6; }

    .fields-card { background: #fff; border-radius: 8px; padding: 20px 24px; border: 1px solid #cbd6e2; margin-bottom: 16px; }
    .field-section-title { font-size: 11px; font-weight: 700; color: #7c98b6; text-transform: uppercase; letter-spacing: 0.6px; margin: 20px 0 10px; }
    .field-section-title:first-child { margin-top: 0; }
    .field-group { margin-bottom: 14px; }
    .field-group label { display: block; font-size: 13px; font-weight: 600; color: #33475b; margin-bottom: 4px; }
    .object-tag { display: inline-block; font-size: 10px; font-weight: 500; padding: 1px 5px; border-radius: 3px; margin-left: 5px; }
    .tag-deal { background: #e8f7f0; color: #00a4bd; }
    .tag-contact { background: #fef0e5; color: #f5833c; }
    .tag-company { background: #e5f0fe; color: #3b82f6; }
    .field-group input { width: 100%; padding: 9px 12px; font-size: 14px; border: 1px solid #cbd6e2; border-radius: 4px; background: #f5f8fa; color: #33475b; transition: border-color 0.15s, background 0.15s; font-family: inherit; }
    .field-group input:focus { outline: none; border-color: #0091ae; background: #fff; }
    .field-group input.missing { border-color: #f2545b; background: #fff8f8; }

    .demo-notice { background: #fff8e6; border: 1px solid #f5c842; border-radius: 6px; padding: 10px 14px; margin-bottom: 16px; font-size: 13px; color: #7a6000; }

    .checkbox-row { display: flex; align-items: center; gap: 8px; margin: 16px 0; font-size: 13px; color: #516f90; }
    .checkbox-row input[type="checkbox"] { width: 16px; height: 16px; flex-shrink: 0; }

    .btn { display: inline-flex; align-items: center; justify-content: center; padding: 10px 24px; font-size: 14px; font-weight: 600; border: none; border-radius: 4px; cursor: pointer; transition: background 0.15s; width: 100%; font-family: inherit; }
    .btn-primary { background: #ff7a59; color: #fff; }
    .btn-primary:hover { background: #ff5c35; }
    .btn-primary:disabled { background: #cbd6e2; cursor: not-allowed; }
    .btn-sm { width: auto; padding: 8px 16px; font-size: 13px; margin-top: 8px; }

    .status { text-align: center; padding: 40px 24px; background: #fff; border-radius: 8px; border: 1px solid #cbd6e2; }
    .status.loading { color: #7c98b6; }
    .status.error { color: #f2545b; }
    .spinner { width: 32px; height: 32px; border: 3px solid #eaf0f6; border-top-color: #0091ae; border-radius: 50%; animation: spin 0.8s linear infinite; margin: 0 auto 12px; }
    @keyframes spin { to { transform: rotate(360deg); } }

    .success-card { background: #fff; border-radius: 8px; padding: 32px 24px; border: 1px solid #00a4bd; text-align: center; }
    .success-icon { font-size: 48px; margin-bottom: 12px; }
    .success-card h2 { font-size: 18px; color: #33475b; margin-bottom: 8px; }
    .success-card p { font-size: 14px; color: #7c98b6; margin-bottom: 20px; }
    .doc-link { display: inline-block; padding: 10px 24px; background: #0091ae; color: #fff; text-decoration: none; border-radius: 4px; font-weight: 600; font-size: 14px; }
    .doc-link:hover { background: #007a94; }
  </style>
</head>
<body>
  <div class="container">

    <!-- ANSICHT: Vertragsauswahl -->
    <div id="view-select">
      <div class="header">
        <h1>Vertragsart wählen</h1>
        <p>Wähle den Vertrag, den du für diesen Deal erstellen möchtest.</p>
      </div>
      ${cardsHtml}
    </div>

    <!-- ANSICHT: Laden -->
    <div id="view-loading" class="status loading hidden">
      <div class="spinner"></div>
      <p>Daten werden geladen...</p>
    </div>

    <!-- ANSICHT: Formular -->
    <div id="view-form" class="hidden">
      <button class="back-link" onclick="goBack()">&larr; Andere Vertragsart wählen</button>
      <div class="header">
        <h1 id="form-title">Vertrag erstellen</h1>
        <p id="form-desc"></p>
      </div>

      <!-- Kontaktauswahl (nur bei mehreren Kontakten sichtbar) -->
      <div id="contact-section" class="contact-section hidden">
        <h2>Ansprechpartner wählen</h2>
        <p class="contact-hint">Wer soll als Kontaktperson im Vertrag stehen? Wechsel aktualisiert die Felder sofort.</p>
        <div id="contact-list"></div>
      </div>

      <!-- Demo-Hinweis -->
      <div id="demo-notice" class="demo-notice hidden">
        ⚡ Demo-Modus: Betrag automatisch auf 6.000 € gesetzt. Du kannst den Wert manuell anpassen.
      </div>

      <!-- Alle Felder -->
      <div class="fields-card">
        <div id="fields-container"></div>
        <div class="checkbox-row">
          <input type="checkbox" id="save-to-hubspot" checked>
          <label for="save-to-hubspot">Eingegebene Daten auch in HubSpot speichern</label>
        </div>
        <button class="btn btn-primary" onclick="handleGenerate()">Vertrag erstellen</button>
      </div>
    </div>

    <!-- ANSICHT: Erstellen -->
    <div id="view-generating" class="status loading hidden">
      <div class="spinner"></div>
      <p>Vertrag wird erstellt...</p>
    </div>

    <!-- ANSICHT: Fehler -->
    <div id="view-error" class="status error hidden">
      <p id="error-message"></p>
      <button class="btn btn-primary btn-sm" onclick="goBack()" style="margin-top:16px">Zurück</button>
    </div>

    <!-- ANSICHT: Erfolg -->
    <div id="view-success" class="success-card hidden">
      <div class="success-icon">&#10003;</div>
      <h2>Vertrag erstellt!</h2>
      <p id="success-details"></p>
      <a id="doc-link" class="doc-link" href="#" target="_blank">Vertrag öffnen</a>
      <br><br>
      <button class="btn btn-primary btn-sm" onclick="goBack()">Weiteren Vertrag erstellen</button>
    </div>

  </div>

  <script>
    const API_URL = "${webAppUrl}";
    const DEAL_ID = "${dealId}";
    const INITIAL_TEMPLATE = "${initialTemplate}";
    const TEMPLATES = ${clientTemplates};
    const FIELD_LABELS = ${clientLabels};

    let allData = null;           // einmal geladen, dann gecacht
    let currentTemplateKey = null;
    let selectedContactId = null;
    let allFieldKeys = [];        // [{ objectType, field, key }]

    // ---- View-Management ----

    const VIEWS = ["select", "loading", "form", "generating", "error", "success"];
    function showView(name) {
      VIEWS.forEach(v => document.getElementById("view-" + v).classList.add("hidden"));
      document.getElementById("view-" + name).classList.remove("hidden");
    }

    function goBack() {
      currentTemplateKey = null;
      showView("select");
    }

    // ---- Init ----

    window.addEventListener("DOMContentLoaded", () => {
      if (INITIAL_TEMPLATE && TEMPLATES[INITIAL_TEMPLATE] && !TEMPLATES[INITIAL_TEMPLATE].disabled) {
        selectTemplate(INITIAL_TEMPLATE);
      } else {
        showView("select");
      }
    });

    // ---- Vertragsart wählen ----

    async function selectTemplate(key) {
      currentTemplateKey = key;
      showView("loading");

      // Daten nur einmal laden, dann aus Cache
      if (!allData) {
        try {
          const resp = await fetch(API_URL + "?action=alldata&dealId=" + DEAL_ID);
          allData = await resp.json();
          if (!allData.success) { showError(allData.error || "Daten konnten nicht geladen werden"); return; }
        } catch (err) {
          showError("Verbindungsfehler: " + err.message);
          return;
        }
      }

      renderForm();
      showView("form");
    }

    // ---- Formular aufbauen ----

    function renderForm() {
      const tmpl = TEMPLATES[currentTemplateKey];
      document.getElementById("form-title").textContent = tmpl.name;
      document.getElementById("form-desc").textContent = tmpl.description || "";
      document.getElementById("demo-notice").classList.toggle("hidden", !tmpl.isDemo);

      renderContactSelector();
      renderFields();
    }

    function renderContactSelector() {
      const contacts = allData.contacts || [];
      const section = document.getElementById("contact-section");

      if (contacts.length <= 1) {
        selectedContactId = contacts[0]?.id || null;
        section.classList.add("hidden");
        return;
      }

      if (!selectedContactId) selectedContactId = contacts[0].id;
      section.classList.remove("hidden");

      const list = document.getElementById("contact-list");
      list.innerHTML = "";

      contacts.forEach(c => {
        const props = c.properties || {};
        const name = [props.firstname, props.lastname].filter(Boolean).join(" ") || "Unbekannt";
        const details = [props.jobtitle, props.email].filter(Boolean).join(" \u00b7 ");
        const isSel = c.id === selectedContactId;

        const div = document.createElement("div");
        div.className = "contact-option" + (isSel ? " selected" : "");
        div.innerHTML =
          '<input type="radio" name="contact" value="' + c.id + '" ' + (isSel ? "checked" : "") + '>' +
          '<div class="contact-info">' +
            '<div class="contact-name">' + esc(name) +
              (props.anrede ? ' <span style="color:#7c98b6;font-weight:400;font-size:12px">(' + esc(props.anrede) + ')</span>' : '') +
            '</div>' +
            '<div class="contact-detail">' + esc(details) + '</div>' +
          '</div>';

        div.addEventListener("click", () => {
          document.querySelectorAll(".contact-option").forEach(el => el.classList.remove("selected"));
          div.classList.add("selected");
          div.querySelector("input").checked = true;
          selectedContactId = c.id;
          updateContactFields(); // sofortiges Update ohne Server-Call
        });

        list.appendChild(div);
      });
    }

    function renderFields() {
      const tmpl = TEMPLATES[currentTemplateKey];
      const deal = allData.deal || { properties: {} };
      const contact = (allData.contacts || []).find(c => c.id === selectedContactId) || { properties: {} };
      const company = allData.company || { properties: {} };

      const container = document.getElementById("fields-container");
      container.innerHTML = "";
      allFieldKeys = [];

      const sections = [
        { label: "Deal",    type: "deal",    fields: tmpl.requiredFields.deal    || [], data: deal,    tagClass: "tag-deal"    },
        { label: "Kontakt", type: "contact", fields: tmpl.requiredFields.contact || [], data: contact, tagClass: "tag-contact" },
        { label: "Firma",   type: "company", fields: tmpl.requiredFields.company || [], data: company, tagClass: "tag-company" },
      ];

      sections.forEach(section => {
        if (!section.fields.length) return;

        const titleEl = document.createElement("h3");
        titleEl.className = "field-section-title";
        titleEl.textContent = section.label;
        container.appendChild(titleEl);

        section.fields.forEach(field => {
          const key = section.type + "_" + field;
          allFieldKeys.push({ objectType: section.type, field, key });

          const label = FIELD_LABELS[field] || field;
          let value = section.data.properties?.[field] || "";
          value = formatFieldValue(field, value);

          // Demo: Betrag immer 6000
          if (tmpl.isDemo && field === "amount") value = "6000";
          // Feld-Defaults (z.B. "not specified yet")
          if (!value && tmpl.fieldDefaults?.[field]) value = tmpl.fieldDefaults[field];

          const inputType = getInputType(field);
          const div = document.createElement("div");
          div.className = "field-group";
          div.innerHTML =
            '<label for="field-' + key + '">' + esc(label) +
            ' <span class="object-tag ' + section.tagClass + '">' + section.label + '</span></label>' +
            '<input type="' + inputType + '" id="field-' + key + '" name="' + key +
            '" value="' + escAttr(value) + '"' +
            (inputType === "number" ? ' step="0.01"' : "") +
            (!value ? ' class="missing"' : "") + '>';
          container.appendChild(div);

          div.querySelector("input").addEventListener("input", function() {
            this.classList.remove("missing");
          });
        });
      });
    }

    // Nur Kontaktfelder aktualisieren wenn Kontakt wechselt (kein Re-Render)
    function updateContactFields() {
      const tmpl = TEMPLATES[currentTemplateKey];
      const contact = (allData.contacts || []).find(c => c.id === selectedContactId) || { properties: {} };

      allFieldKeys.filter(f => f.objectType === "contact").forEach(({ field, key }) => {
        const input = document.getElementById("field-" + key);
        if (!input) return;
        let value = contact.properties?.[field] || "";
        value = formatFieldValue(field, value);
        input.value = value;
        input.classList.toggle("missing", !value);
      });
    }

    // ---- Vertrag generieren ----

    async function handleGenerate() {
      // Pflichtfelder prüfen
      let firstMissing = null;
      for (const { key } of allFieldKeys) {
        const input = document.getElementById("field-" + key);
        if (input && !input.value.trim()) {
          input.classList.add("missing");
          if (!firstMissing) firstMissing = input;
        }
      }
      if (firstMissing) {
        firstMissing.scrollIntoView({ behavior: "smooth", block: "center" });
        firstMissing.focus();
        return;
      }

      showView("generating");

      try {
        // Alle Feldwerte sammeln
        const fieldValues = {};
        allFieldKeys.forEach(({ key }) => {
          const input = document.getElementById("field-" + key);
          if (input) fieldValues[key] = input.value;
        });

        // Optional in HubSpot speichern
        if (document.getElementById("save-to-hubspot").checked) {
          let updateParams = "action=update&dealId=" + DEAL_ID;
          updateParams += "&contactId=" + (selectedContactId || "");
          updateParams += "&companyId=" + (allData.companyId || "");
          for (const [k, v] of Object.entries(fieldValues)) {
            if (v) updateParams += "&update_" + k + "=" + encodeURIComponent(v);
          }
          await fetch(API_URL + "?" + updateParams);
        }

        // Vertrag generieren
        let genParams = "action=generate&dealId=" + DEAL_ID + "&template=" + currentTemplateKey;
        if (selectedContactId) genParams += "&contactId=" + selectedContactId;
        for (const [k, v] of Object.entries(fieldValues)) {
          if (v) genParams += "&override_" + k + "=" + encodeURIComponent(v);
        }

        const resp = await fetch(API_URL + "?" + genParams);
        const result = await resp.json();
        if (!result.success) throw new Error(result.error || "Unbekannter Fehler");

        document.getElementById("success-details").textContent =
          result.templateName + " \u00fc" + "r " + result.companyName + " (" + result.contactName + ")";
        document.getElementById("doc-link").href = result.docUrl;
        showView("success");

      } catch (err) {
        showError("Fehler bei der Erstellung: " + err.message);
      }
    }

    // ---- Hilfsfunktionen ----

    function showError(msg) {
      document.getElementById("error-message").textContent = msg;
      showView("error");
    }

    function getInputType(field) {
      if (field.includes("email")) return "email";
      if (field.includes("date") || field.includes("datum")) return "date";
      if (field === "amount" || field === "annualrevenue" || field.includes("betrag") || field.includes("preis")) return "number";
      return "text";
    }

    function formatFieldValue(field, value) {
      if (value === null || value === undefined || value === "") return "";
      if (field.includes("date") || field.includes("datum")) {
        const num = Number(value);
        if (!isNaN(num) && num > 0) {
          return new Date(num).toISOString().slice(0, 10);
        }
        if (/^\d{4}-\d{2}-\d{2}/.test(String(value))) return String(value).slice(0, 10);
        return String(value);
      }
      if (field === "amount" || field === "annualrevenue" || field.includes("betrag") || field.includes("preis")) {
        const num = parseFloat(value);
        return isNaN(num) ? String(value) : String(num);
      }
      return String(value);
    }

    function esc(s) {
      return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    }
    function escAttr(s) {
      return String(s || "").replace(/&/g, "&amp;").replace(/"/g, "&quot;");
    }
  </script>
</body>
</html>`;
}

// ===================== TEST-FUNKTIONEN =======================

function testCheckData() {
  const TEST_DEAL_ID = "156850940103";
  const e = { parameter: { dealId: TEST_DEAL_ID, template: "angebot", action: "check" } };
  const result = serveCheckData(e);
  Logger.log(result.getContent());
}

function testGenerateContract() {
  const TEST_DEAL_ID = "156850940103";
  const result = generateContract(TEST_DEAL_ID, "angebot", {});
  Logger.log(JSON.stringify(result));
}

function testGetContacts() {
  const TEST_DEAL_ID = "156850940103";
  const contacts = getAllAssociatedContacts(TEST_DEAL_ID);
  Logger.log("Kontakte gefunden: " + contacts.length);
  contacts.forEach(c => Logger.log(c.firstname + " " + c.lastname + " (" + c.email + ")"));
}

function listAllProperties() {
  for (const type of ["deals", "contacts", "companies"]) {
    const data = hubspotRequest("/crm/v3/properties/" + type);
    const props = data.results.map((p) => p.name + " (" + p.label + ")").sort();
    Logger.log("=== " + type.toUpperCase() + " ===\n" + props.join("\n"));
  }
}