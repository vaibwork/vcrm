import React, { createContext, useContext, useEffect, useState } from 'react';
// Import helper to create a Supabase client.  The '@supabase/supabase-js'
// dependency must be installed.  When supabaseUrl and supabaseKey are
// provided (via Settings), getSupabaseClient() will construct a client.
// We avoid importing the official Supabase client because it cannot be installed
// in this environment. Instead, we provide our own helper functions below
// that use the Supabase REST API directly via fetch. These helpers are
// defined later in the DataProvider component.

// Create a context to hold all data and operations. The app stores its state
// in localStorage so that user data persists between reloads without a
// backend. If localStorage is empty on first load the provider
// initialises sensible defaults such as the default login credentials
// (123456/123456) and empty lists for services, vendors, clients, etc.

const DataContext = createContext();

// Utility: parse JSON from localStorage safely
function safeParse(item) {
  try {
    return JSON.parse(item);
  } catch (e) {
    return null;
  }
}

export function DataProvider({ children }) {
  // Application state. Each piece of state corresponds to one module of
  // functionality. Data is loaded from localStorage on mount and saved back
  // whenever it changes via a side effect.
  const [credentials, setCredentials] = useState({ id: '123456', password: '123456' });
  const [loggedIn, setLoggedIn] = useState(false);
  const [services, setServices] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [clients, setClients] = useState([]);
  const [meetings, setMeetings] = useState([]);
  const [companyProfile, setCompanyProfile] = useState({
    name: '',
    hsn: '',
    gst: '',
    bankDetails: '',
    upi: '',
    logo: null, // base64 string
    address: '',
    notes: '',
    terms: '',
    phone: '',
    email: '',
    signature: null, // base64 string
    // Dimensions for logo and signature used in PDFs (in pixels)
    logoWidth: 150,
    logoHeight: 60,
    signatureWidth: 150,
    signatureHeight: 60,
  });
  const [quotations, setQuotations] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [quoteCounter, setQuoteCounter] = useState(1);
  const [invoiceCounter, setInvoiceCounter] = useState(1);

  // Additional datasets for new features
  // List of expenses recorded against vendors and other categories.
  const [expenses, setExpenses] = useState([]);
  // Payment records capturing partial or full payments against invoices.
  const [payments, setPayments] = useState([]);
  // Sales records created when invoices are fully paid.
  const [sales, setSales] = useState([]);
  // Lender records for tracking loans taken and repayments.
  const [lenders, setLenders] = useState([]);
  // API key for GST number lookup. Stored here to allow remote fetches from client pages.
  const [gstApiKey, setGstApiKey] = useState('');

  // Supabase configuration.  The user can set these via the Settings page.
  // When both url and key are present data is synchronised with Supabase
  // using the REST API helpers defined below.  We don't instantiate a
  // Supabase client here because the official library is unavailable.
  const [supabaseUrl, setSupabaseUrl] = useState('');
  const [supabaseKey, setSupabaseKey] = useState('');

  /**
   * --- Supabase REST Helpers ---
   *
   * These helper functions perform CRUD operations against Supabase tables
   * using the REST API. They require supabaseUrl and supabaseKey to be
   * configured. Requests include both the API key and bearer token for
   * authentication. When the project is not configured with Supabase
   * credentials these helpers will do nothing (or return empty arrays).
   */
  const fetchTable = async (table) => {
    if (!supabaseUrl || !supabaseKey) return [];
    const response = await fetch(`${supabaseUrl}/rest/v1/${table}?select=*`, {
      headers: {
        apikey: supabaseKey,
        Authorization: `Bearer ${supabaseKey}`,
      },
    });
    if (!response.ok) {
      throw new Error(`Failed to fetch ${table}: ${response.status}`);
    }
    return response.json();
  };

  const insertRecord = async (table, record) => {
    if (!supabaseUrl || !supabaseKey) return;
    await fetch(`${supabaseUrl}/rest/v1/${table}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: supabaseKey,
        Authorization: `Bearer ${supabaseKey}`,
        Prefer: 'return=minimal',
      },
      body: JSON.stringify(record),
    });
  };

  const updateRecord = async (table, id, data) => {
    if (!supabaseUrl || !supabaseKey) return;
    await fetch(`${supabaseUrl}/rest/v1/${table}?id=eq.${id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        apikey: supabaseKey,
        Authorization: `Bearer ${supabaseKey}`,
        Prefer: 'return=minimal',
      },
      body: JSON.stringify(data),
    });
  };

  const deleteRecord = async (table, id) => {
    if (!supabaseUrl || !supabaseKey) return;
    await fetch(`${supabaseUrl}/rest/v1/${table}?id=eq.${id}`, {
      method: 'DELETE',
      headers: {
        apikey: supabaseKey,
        Authorization: `Bearer ${supabaseKey}`,
      },
    });
  };

  const upsertRecord = async (table, record) => {
    if (!supabaseUrl || !supabaseKey) return;
    // Use upsert by specifying on conflict id parameter in Prefer header
    await fetch(`${supabaseUrl}/rest/v1/${table}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: supabaseKey,
        Authorization: `Bearer ${supabaseKey}`,
        Prefer: 'resolution=merge-duplicates',
      },
      body: JSON.stringify(record),
    });
  };

  // On mount load saved data from localStorage
  useEffect(() => {
    // Load stored data from localStorage in case Supabase is not configured.
    const stored = safeParse(localStorage.getItem('vaibwork_data'));
    // Load Supabase credentials from localStorage (if previously saved via Settings)
    const supa = safeParse(localStorage.getItem('vaibwork_supabase'));
    if (supa && supa.url && supa.key) {
      setSupabaseUrl(supa.url);
      setSupabaseKey(supa.key);
    }
    if (!supa && stored) {
      // If Supabase is not configured, fall back to localStorage.
      setCredentials(stored.credentials || { id: '123456', password: '123456' });
      setServices(stored.services || []);
      setVendors(stored.vendors || []);
      setClients(stored.clients || []);
      setMeetings(stored.meetings || []);
      setCompanyProfile(stored.companyProfile ? { ...companyProfile, ...stored.companyProfile } : companyProfile);
      setQuotations(stored.quotations || []);
      setInvoices(stored.invoices || []);
      setQuoteCounter(stored.quoteCounter || 1);
      setInvoiceCounter(stored.invoiceCounter || 1);
      setExpenses(stored.expenses || []);
      setPayments(stored.payments || []);
      setSales(stored.sales || []);
      setLenders(stored.lenders || []);
      setGstApiKey(stored.gstApiKey || '');
    }
    // Persist login state across reloads within a session. Use sessionStorage so
    // the user is logged out when the browser closes.
    const logged = sessionStorage.getItem('vaibwork_logged');
    if (logged === 'true') setLoggedIn(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // When Supabase configuration is set, fetch data from Supabase tables.
  // We use the REST API helpers defined below instead of the Supabase client.
  useEffect(() => {
    if (!supabaseUrl || !supabaseKey) return;
    const fetchAll = async () => {
      try {
        const svc = await fetchTable('services');
        setServices(svc || []);
        const ven = await fetchTable('vendors');
        setVendors(ven || []);
        const cli = await fetchTable('clients');
        setClients(cli || []);
        const meet = await fetchTable('meetings');
        setMeetings(meet || []);
        const comp = await fetchTable('company_profile');
        if (comp && comp.length > 0) {
          setCompanyProfile((prev) => ({ ...prev, ...comp[0] }));
        }
        const quo = await fetchTable('quotations');
        setQuotations(quo || []);
        const inv = await fetchTable('invoices');
        setInvoices(inv || []);
        const exp = await fetchTable('expenses');
        setExpenses(exp || []);
        const pay = await fetchTable('payments');
        setPayments(pay || []);
        const sal = await fetchTable('sales');
        setSales(sal || []);
        const lend = await fetchTable('lenders');
        setLenders(lend || []);
        const keys = await fetchTable('settings');
        if (keys && keys.length > 0) {
          setGstApiKey(keys[0].gstApiKey || '');
          setQuoteCounter(keys[0].quoteCounter || 1);
          setInvoiceCounter(keys[0].invoiceCounter || 1);
        }
      } catch (err) {
        console.error('Error fetching data from Supabase', err);
      }
    };
    fetchAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [supabaseUrl, supabaseKey]);

  // Persist state to localStorage whenever relevant parts change
  useEffect(() => {
    const data = {
      credentials,
      services,
      vendors,
      clients,
      meetings,
      companyProfile,
      quotations,
      invoices,
      quoteCounter,
      invoiceCounter,
      expenses,
      payments,
      sales,
      lenders,
      gstApiKey,
    };
    localStorage.setItem('vaibwork_data', JSON.stringify(data));
  }, [credentials, services, vendors, clients, meetings, companyProfile, quotations, invoices, quoteCounter, invoiceCounter, expenses, payments, sales, lenders, gstApiKey]);

  // When Supabase configuration changes, persist it to localStorage. A
  // new client is not created because we use fetch-based helpers.
  useEffect(() => {
    if (supabaseUrl && supabaseKey) {
      localStorage.setItem('vaibwork_supabase', JSON.stringify({ url: supabaseUrl, key: supabaseKey }));
      // Immediately fetch remote data to sync state
      (async () => {
        try {
          const svc = await fetchTable('services');
          setServices(svc || []);
          const ven = await fetchTable('vendors');
          setVendors(ven || []);
          const cli = await fetchTable('clients');
          setClients(cli || []);
          const meet = await fetchTable('meetings');
          setMeetings(meet || []);
          const comp = await fetchTable('company_profile');
          if (comp && comp.length > 0) {
            setCompanyProfile((prev) => ({ ...prev, ...comp[0] }));
          }
          const quo = await fetchTable('quotations');
          setQuotations(quo || []);
          const inv = await fetchTable('invoices');
          setInvoices(inv || []);
          const exp = await fetchTable('expenses');
          setExpenses(exp || []);
          const pay = await fetchTable('payments');
          setPayments(pay || []);
          const sal = await fetchTable('sales');
          setSales(sal || []);
          const lend = await fetchTable('lenders');
          setLenders(lend || []);
          const keys = await fetchTable('settings');
          if (keys && keys.length > 0) {
            setGstApiKey(keys[0].gstApiKey || '');
            setQuoteCounter(keys[0].quoteCounter || 1);
            setInvoiceCounter(keys[0].invoiceCounter || 1);
          }
        } catch (err) {
          console.error('Error syncing data from Supabase', err);
        }
      })();
    }
  }, [supabaseUrl, supabaseKey]);

  // Login function verifies credentials and sets loggedIn true when matched
  const login = (id, password) => {
    if (id === credentials.id && password === credentials.password) {
      setLoggedIn(true);
      sessionStorage.setItem('vaibwork_logged', 'true');
      return true;
    }
    return false;
  };

  // Logout resets loggedIn state and sessionStorage flag
  const logout = () => {
    setLoggedIn(false);
    sessionStorage.removeItem('vaibwork_logged');
  };

  // Change credentials
  const updateCredentials = (id, password) => {
    setCredentials({ id, password });
  };

  /**
   * Update Supabase configuration.  When called with a URL and anon key,
   * these values are stored in state and localStorage and a new client
   * is instantiated.  Existing data will be synchronised from the
   * remote tables on next load.
   * @param {string} url Supabase project URL
   * @param {string} key Supabase anon key
   */
  const updateSupabaseConfig = (url, key) => {
    setSupabaseUrl(url);
    setSupabaseKey(key);
  };

  // Utility to generate incremental quote/invoice numbers
  const generateQuoteNumber = () => {
    const num = String(quoteCounter).padStart(6, '0');
    // Increment local counter
    const newValue = quoteCounter + 1;
    setQuoteCounter(newValue);
    // Persist counter to Supabase settings table if configured via REST
    if (supabaseUrl && supabaseKey) {
      upsertRecord('settings', { id: 'singleton', quoteCounter: newValue });
    }
    return `QT-${num}`;
  };

  const generateInvoiceNumber = () => {
    const num = String(invoiceCounter).padStart(6, '0');
    const newValue = invoiceCounter + 1;
    setInvoiceCounter(newValue);
    if (supabaseUrl && supabaseKey) {
      upsertRecord('settings', { id: 'singleton', invoiceCounter: newValue });
    }
    return `INV-${num}`;
  };

  // CRUD operations for each dataset

  // Services CRUD with optional Supabase persistence
  const addService = async (service) => {
    const newItem = { ...service, id: Date.now().toString() };
    setServices((prev) => [...prev, newItem]);
    if (supabaseUrl && supabaseKey) {
      try {
        await insertRecord('services', newItem);
      } catch (err) {
        console.error('Error adding service to Supabase', err);
      }
    }
  };
  const updateService = async (id, data) => {
    setServices((prev) => prev.map((s) => (s.id === id ? { ...s, ...data } : s)));
    if (supabaseUrl && supabaseKey) {
      try {
        await updateRecord('services', id, data);
      } catch (err) {
        console.error('Error updating service in Supabase', err);
      }
    }
  };
  const removeService = async (id) => {
    setServices((prev) => prev.filter((s) => s.id !== id));
    if (supabaseUrl && supabaseKey) {
      try {
        await deleteRecord('services', id);
      } catch (err) {
        console.error('Error deleting service from Supabase', err);
      }
    }
  };

  // Vendors CRUD
  const addVendor = async (vendor) => {
    const newItem = { ...vendor, id: Date.now().toString() };
    setVendors((prev) => [...prev, newItem]);
    if (supabaseUrl && supabaseKey) {
      try {
        await insertRecord('vendors', newItem);
      } catch (err) {
        console.error('Error adding vendor to Supabase', err);
      }
    }
  };
  const updateVendor = async (id, data) => {
    setVendors((prev) => prev.map((v) => (v.id === id ? { ...v, ...data } : v)));
    if (supabaseUrl && supabaseKey) {
      try {
        await updateRecord('vendors', id, data);
      } catch (err) {
        console.error('Error updating vendor in Supabase', err);
      }
    }
  };
  const removeVendor = async (id) => {
    setVendors((prev) => prev.filter((v) => v.id !== id));
    if (supabaseUrl && supabaseKey) {
      try {
        await deleteRecord('vendors', id);
      } catch (err) {
        console.error('Error deleting vendor from Supabase', err);
      }
    }
  };

  // Clients CRUD
  const addClient = async (client) => {
    const newItem = { ...client, id: Date.now().toString() };
    setClients((prev) => [...prev, newItem]);
    if (supabaseUrl && supabaseKey) {
      try {
        await insertRecord('clients', newItem);
      } catch (err) {
        console.error('Error adding client to Supabase', err);
      }
    }
  };
  const updateClient = async (id, data) => {
    setClients((prev) => prev.map((c) => (c.id === id ? { ...c, ...data } : c)));
    if (supabaseUrl && supabaseKey) {
      try {
        await updateRecord('clients', id, data);
      } catch (err) {
        console.error('Error updating client in Supabase', err);
      }
    }
  };
  const removeClient = async (id) => {
    setClients((prev) => prev.filter((c) => c.id !== id));
    if (supabaseUrl && supabaseKey) {
      try {
        await deleteRecord('clients', id);
      } catch (err) {
        console.error('Error deleting client from Supabase', err);
      }
    }
  };

  // Meetings CRUD
  const addMeeting = async (meeting) => {
    const newItem = { ...meeting, id: Date.now().toString() };
    setMeetings((prev) => [...prev, newItem]);
    if (supabaseUrl && supabaseKey) {
      try {
        await insertRecord('meetings', newItem);
      } catch (err) {
        console.error('Error adding meeting to Supabase', err);
      }
    }
  };
  const updateMeeting = async (id, data) => {
    setMeetings((prev) => prev.map((m) => (m.id === id ? { ...m, ...data } : m)));
    if (supabaseUrl && supabaseKey) {
      try {
        await updateRecord('meetings', id, data);
      } catch (err) {
        console.error('Error updating meeting in Supabase', err);
      }
    }
  };
  const removeMeeting = async (id) => {
    setMeetings((prev) => prev.filter((m) => m.id !== id));
    if (supabaseUrl && supabaseKey) {
      try {
        await deleteRecord('meetings', id);
      } catch (err) {
        console.error('Error deleting meeting from Supabase', err);
      }
    }
  };

  // Company profile
  const saveCompanyProfile = async (data) => {
    setCompanyProfile((prev) => ({ ...prev, ...data }));
    if (supabaseUrl && supabaseKey) {
      try {
        await upsertRecord('company_profile', { id: 'singleton', ...data });
      } catch (err) {
        console.error('Error saving company profile to Supabase', err);
      }
    }
  };

  // Quotations CRUD
  const addQuotation = async (quotation) => {
    const newItem = { ...quotation, id: Date.now().toString() };
    setQuotations((prev) => [...prev, newItem]);
    if (supabaseUrl && supabaseKey) {
      try {
        await insertRecord('quotations', newItem);
      } catch (err) {
        console.error('Error adding quotation to Supabase', err);
      }
    }
  };
  const updateQuotation = async (id, data) => {
    setQuotations((prev) => prev.map((q) => (q.id === id ? { ...q, ...data } : q)));
    if (supabaseUrl && supabaseKey) {
      try {
        await updateRecord('quotations', id, data);
      } catch (err) {
        console.error('Error updating quotation in Supabase', err);
      }
    }
  };
  const removeQuotation = async (id) => {
    setQuotations((prev) => prev.filter((q) => q.id !== id));
    if (supabaseUrl && supabaseKey) {
      try {
        await deleteRecord('quotations', id);
      } catch (err) {
        console.error('Error deleting quotation from Supabase', err);
      }
    }
  };

  // Invoices CRUD
  const addInvoice = async (invoice) => {
    const newItem = { ...invoice, id: Date.now().toString() };
    setInvoices((prev) => [...prev, newItem]);
    if (supabaseUrl && supabaseKey) {
      try {
        await insertRecord('invoices', newItem);
      } catch (err) {
        console.error('Error adding invoice to Supabase', err);
      }
    }
  };
  const updateInvoice = async (id, data) => {
    setInvoices((prev) => prev.map((inv) => (inv.id === id ? { ...inv, ...data } : inv)));
    if (supabaseUrl && supabaseKey) {
      try {
        await updateRecord('invoices', id, data);
      } catch (err) {
        console.error('Error updating invoice in Supabase', err);
      }
    }
  };
  const removeInvoice = async (id) => {
    setInvoices((prev) => prev.filter((inv) => inv.id !== id));
    if (supabaseUrl && supabaseKey) {
      try {
        await deleteRecord('invoices', id);
      } catch (err) {
        console.error('Error deleting invoice from Supabase', err);
      }
    }
  };

  // Expense operations
  const addExpense = async (expense) => {
    const newItem = { ...expense, id: Date.now().toString() };
    setExpenses((prev) => [...prev, newItem]);
    if (supabaseUrl && supabaseKey) {
      try {
        await insertRecord('expenses', newItem);
      } catch (err) {
        console.error('Error adding expense to Supabase', err);
      }
    }
  };
  const updateExpense = async (id, data) => {
    setExpenses((prev) => prev.map((ex) => (ex.id === id ? { ...ex, ...data } : ex)));
    if (supabaseUrl && supabaseKey) {
      try {
        await updateRecord('expenses', id, data);
      } catch (err) {
        console.error('Error updating expense in Supabase', err);
      }
    }
  };
  const removeExpense = async (id) => {
    setExpenses((prev) => prev.filter((ex) => ex.id !== id));
    if (supabaseUrl && supabaseKey) {
      try {
        await deleteRecord('expenses', id);
      } catch (err) {
        console.error('Error deleting expense from Supabase', err);
      }
    }
  };

  // Payment operations
  const addPayment = async (payment) => {
    const newItem = { ...payment, id: Date.now().toString() };
    setPayments((prev) => [...prev, newItem]);
    if (supabaseUrl && supabaseKey) {
      try {
        await insertRecord('payments', newItem);
      } catch (err) {
        console.error('Error adding payment to Supabase', err);
      }
    }
  };
  const updatePayment = async (id, data) => {
    setPayments((prev) => prev.map((p) => (p.id === id ? { ...p, ...data } : p)));
    if (supabaseUrl && supabaseKey) {
      try {
        await updateRecord('payments', id, data);
      } catch (err) {
        console.error('Error updating payment in Supabase', err);
      }
    }
  };
  const removePayment = async (id) => {
    setPayments((prev) => prev.filter((p) => p.id !== id));
    if (supabaseUrl && supabaseKey) {
      try {
        await deleteRecord('payments', id);
      } catch (err) {
        console.error('Error deleting payment from Supabase', err);
      }
    }
  };

  // Sales operations
  const addSale = async (sale) => {
    const newItem = { ...sale, id: Date.now().toString() };
    setSales((prev) => [...prev, newItem]);
    if (supabaseUrl && supabaseKey) {
      try {
        await insertRecord('sales', newItem);
      } catch (err) {
        console.error('Error adding sale to Supabase', err);
      }
    }
  };
  const updateSale = async (id, data) => {
    setSales((prev) => prev.map((s) => (s.id === id ? { ...s, ...data } : s)));
    if (supabaseUrl && supabaseKey) {
      try {
        await updateRecord('sales', id, data);
      } catch (err) {
        console.error('Error updating sale in Supabase', err);
      }
    }
  };
  const removeSale = async (id) => {
    setSales((prev) => prev.filter((s) => s.id !== id));
    if (supabaseUrl && supabaseKey) {
      try {
        await deleteRecord('sales', id);
      } catch (err) {
        console.error('Error deleting sale from Supabase', err);
      }
    }
  };

  // Lender operations
  const addLender = async (lender) => {
    const newItem = { ...lender, id: Date.now().toString() };
    setLenders((prev) => [...prev, newItem]);
    if (supabaseUrl && supabaseKey) {
      try {
        await insertRecord('lenders', newItem);
      } catch (err) {
        console.error('Error adding lender to Supabase', err);
      }
    }
  };
  const updateLender = async (id, data) => {
    setLenders((prev) => prev.map((l) => (l.id === id ? { ...l, ...data } : l)));
    if (supabaseUrl && supabaseKey) {
      try {
        await updateRecord('lenders', id, data);
      } catch (err) {
        console.error('Error updating lender in Supabase', err);
      }
    }
  };
  const removeLender = async (id) => {
    setLenders((prev) => prev.filter((l) => l.id !== id));
    if (supabaseUrl && supabaseKey) {
      try {
        await deleteRecord('lenders', id);
      } catch (err) {
        console.error('Error deleting lender from Supabase', err);
      }
    }
  };

  // GST API key
  const updateGstApiKey = (key) => {
    setGstApiKey(key);
  };

  const value = {
    credentials,
    loggedIn,
    services,
    vendors,
    clients,
    meetings,
    companyProfile,
    quotations,
    invoices,
    quoteCounter,
    invoiceCounter,
    login,
    logout,
    updateCredentials,
    addService,
    updateService,
    removeService,
    addVendor,
    updateVendor,
    removeVendor,
    addClient,
    updateClient,
    removeClient,
    addMeeting,
    updateMeeting,
    removeMeeting,
    saveCompanyProfile,
    addQuotation,
    updateQuotation,
    removeQuotation,
    addInvoice,
    updateInvoice,
    removeInvoice,
    generateQuoteNumber,
    generateInvoiceNumber,
    // New state & operations
    expenses,
    addExpense,
    updateExpense,
    removeExpense,
    payments,
    addPayment,
    updatePayment,
    removePayment,
    sales,
    addSale,
    updateSale,
    removeSale,
    lenders,
    addLender,
    updateLender,
    removeLender,
    gstApiKey,
    updateGstApiKey,
    supabaseUrl,
    supabaseKey,
    updateSupabaseConfig,
  };

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export const useData = () => useContext(DataContext);