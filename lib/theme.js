// lib/theme.js
export const COLORS = {
  primary:   '#0052CC',
  primaryDk: '#003D99',
  primaryLt: '#EFF6FF',
  accent:    '#10b981',
  accentDk:  '#059669',
  accentLt:  '#ECFDF5',
  gold:      '#F59E0B',
  red:       '#EF4444',
  purple:    '#8B5CF6',
  bg:        '#F0F4FA',
  card:      '#FFFFFF',
  text:      '#0F172A',
  textSub:   '#64748B',
  textLight: '#94A3B8',
  border:    '#E2E8F0',
};

export const CASTE_CONFIG = {
  General: { bg: '#EFF6FF', text: '#1D4ED8', gradient: ['#1D4ED8','#3B82F6'] },
  OBC:     { bg: '#FFF7ED', text: '#C2410C', gradient: ['#EA580C','#F97316'] },
  SC:      { bg: '#FDF4FF', text: '#7E22CE', gradient: ['#7E22CE','#A855F7'] },
  ST:      { bg: '#ECFDF5', text: '#065F46', gradient: ['#065F46','#10B981'] },
  EWS:     { bg: '#FFFBEB', text: '#92400E', gradient: ['#92400E','#F59E0B'] },
};

export const fmtIncome = n =>
  !n ? '—' : n >= 100000 ? `₹${(n/100000).toFixed(1)}L` : `₹${n.toLocaleString('en-IN')}`;

export const DEMO_USER = {
  name: 'Rajesh Kumar',
  phone: '9876543210',
  caste: 'OBC',
  annualIncome: 250000,
  district: 'Nagpur',
  dob: '15/08/1990',
  address: 'Ward No. 12, Sitabuldi, Nagpur - 440012',
  aadhaar: 'XXXX-XXXX-3456',
  rationCard: 'MH-NG-2023-12345',
};

export const DEMO_SCHEMES = [
  { id:'1', name:'PM Awas Yojana',      ministry:'Housing Ministry',     status:'active', color:'#0D47A1', icon:'home',            beneficiaries:'2.1 Cr', eligibleCastes:['All'],                maxIncome:500000, deadline:'31 Mar 2025', documents:['Aadhaar','Income Cert','Bank Passbook'],        benefit:'₹1.5 Lakh Subsidy' },
  { id:'2', name:'PM Kisan Samman',     ministry:'Agriculture Ministry', status:'active', color:'#1B5E20', icon:'leaf',            beneficiaries:'8.5 Cr', eligibleCastes:['All'],                maxIncome:800000, deadline:'Ongoing',      documents:['Aadhaar','Land Record','Bank Account'],         benefit:'₹6,000/year' },
  { id:'3', name:'Ayushman Bharat',     ministry:'Health Ministry',      status:'active', color:'#880E4F', icon:'medical',         beneficiaries:'5.0 Cr', eligibleCastes:['SC','ST','OBC','EWS'],maxIncome:300000, deadline:'Ongoing',      documents:['Aadhaar','Ration Card','Income Cert'],          benefit:'₹5 Lakh Health Cover' },
  { id:'4', name:'SC/ST Scholarship',   ministry:'Social Justice',       status:'active', color:'#4527A0', icon:'school',          beneficiaries:'1.2 Cr', eligibleCastes:['SC','ST'],            maxIncome:250000, deadline:'15 Apr 2025',  documents:['Caste Cert','Income Cert','Marksheet'],         benefit:'₹12,000/year' },
  { id:'5', name:'OBC Pre-Matric',      ministry:'Education Ministry',   status:'active', color:'#E65100', icon:'book',            beneficiaries:'0.8 Cr', eligibleCastes:['OBC'],                maxIncome:100000, deadline:'30 Apr 2025',  documents:['OBC Cert','Income Cert','School ID'],           benefit:'₹4,500/year' },
  { id:'6', name:'EWS Housing Scheme',  ministry:'Housing Ministry',     status:'active', color:'#00695C', icon:'business',        beneficiaries:'0.5 Cr', eligibleCastes:['EWS','General'],      maxIncome:800000, deadline:'31 Dec 2025',  documents:['EWS Cert','Income Cert','Domicile'],            benefit:'₹2.5 Lakh Subsidy' },
  { id:'7', name:'Scholarship for Girls',ministry:'Women & Child',       status:'active', color:'#AD1457', icon:'female',          beneficiaries:'0.3 Cr', eligibleCastes:['SC','ST','OBC'],      maxIncome:200000, deadline:'20 Mar 2025',  documents:['Caste Cert','School Record','Bank Account'],    benefit:'₹10,000/year' },
  { id:'8', name:'Mudra Loan Yojana',   ministry:'MSME Ministry',        status:'active', color:'#1565C0', icon:'cash',            beneficiaries:'3.2 Cr', eligibleCastes:['All'],                maxIncome:1000000,deadline:'Ongoing',      documents:['Aadhaar','PAN','Business Plan'],                benefit:'Loan upto ₹10 Lakh' },
];

export const DEMO_NOTIFICATIONS = [
  { id:'n1', title:'Application Approved!',     body:'Your PM Awas Yojana application has been approved.',        time:'2 hrs ago',   type:'success', read:false },
  { id:'n2', title:'Document Required',         body:'Please upload Income Certificate for Ayushman Bharat.',    time:'1 day ago',   type:'warning', read:false },
  { id:'n3', title:'New Scheme Available',      body:'OBC Pre-Matric Scholarship deadline extended to Apr 30.',  time:'2 days ago',  type:'info',    read:true  },
  { id:'n4', title:'Application Submitted',     body:'Your application JSP123456 has been received.',            time:'3 days ago',  type:'success', read:true  },
  { id:'n5', title:'Helpdesk Response',         body:'Your query #HD789 has been resolved. Rate our service.',   time:'5 days ago',  type:'info',    read:true  },
];

export const DEMO_APPLICATIONS = [
  { id:'a1', schemeName:'PM Awas Yojana',    trackingId:'JSP100001', status:'approved',   appliedDate:'10 Jan 2025', lastUpdate:'18 Jan 2025', amount:'₹1.5 Lakh' },
  { id:'a2', schemeName:'Ayushman Bharat',   trackingId:'JSP100002', status:'pending',    appliedDate:'15 Jan 2025', lastUpdate:'16 Jan 2025', amount:'₹5 Lakh'   },
  { id:'a3', schemeName:'OBC Pre-Matric',    trackingId:'JSP100003', status:'processing', appliedDate:'20 Jan 2025', lastUpdate:'22 Jan 2025', amount:'₹4,500'    },
  { id:'a4', schemeName:'PM Kisan Samman',   trackingId:'JSP100004', status:'rejected',   appliedDate:'01 Feb 2025', lastUpdate:'05 Feb 2025', amount:'₹6,000'    },
];