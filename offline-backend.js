/**
 * Digital Village - Browser Fallback Backend (localStorage)
 * Used automatically when index.html is opened via file:// or a static server (e.g., Live Server)
 * without node server.js running.
 */
(function (global) {
  const STORAGE_KEY = "village_friend_db_v3";
  const SEED = {
  "schemes": [
      {
        "id": "pm-kisan",
        "title": "PM-Kisan Samman Nidhi",
        "category": "Agriculture & Farmers",
        "filterTags": [
          "Agriculture"
        ],
        "badge": "Most Popular",
        "badgeStyle": "bg-emerald-100 text-emerald-800 border-emerald-300",
        "financialBenefit": "₹6,000 / year (in 3 equal installments of ₹2,000)",
        "description": "Direct income support of ₹6,000 annually credited directly into bank accounts of all landholding farmer families.",
        "processingTime": "7 - 15 Days",
        "officialPortal": "https://pmkisan.gov.in/",
        "documentsRequired": [
          "Aadhaar Card",
          "Land Ownership Papers (Khatauni)",
          "Bank Passbook (DBT Linked)",
          "Mobile Number"
        ],
        "eligibility": {
          "occupations": [
            "farmer"
          ],
          "requiresLand": true,
          "maxIncome": 250000
        },
        "bookmarked": true,
        "image": "./assets/schemes/pm-kisan.jpg"
      },
      {
        "id": "ayushman-bharat",
        "title": "Ayushman Bharat PM-JAY",
        "category": "Healthcare & Wellness",
        "filterTags": [
          "Healthcare"
        ],
        "badge": "Health Security",
        "badgeStyle": "bg-rose-100 text-rose-800 border-rose-300",
        "financialBenefit": "₹5,00,000 / family / year free cashless hospitalization",
        "description": "World's largest government-funded healthcare assurance scheme giving up to ₹5 Lakh free secondary and tertiary care hospitalization.",
        "processingTime": "Instant / 24 Hours",
        "officialPortal": "https://beneficiary.nha.gov.in/",
        "documentsRequired": [
          "Aadhaar Card",
          "Ration Card / Family ID",
          "SECC-2011 Verification"
        ],
        "eligibility": {
          "occupations": [
            "farmer",
            "laborer",
            "artisan",
            "woman",
            "youth",
            "senior",
            "business"
          ],
          "maxIncome": 250000,
          "bplPriority": true
        },
        "bookmarked": true,
        "image": "./assets/schemes/ayushman-bharat.jpg"
      },
      {
        "id": "pmay-gramin",
        "title": "Pradhan Mantri Awas Yojana - Gramin",
        "category": "Housing & Infrastructure",
        "filterTags": [
          "Housing"
        ],
        "badge": "Housing For All",
        "badgeStyle": "bg-blue-100 text-blue-800 border-blue-300",
        "financialBenefit": "₹1,20,000 (Plains) / ₹1,30,000 (Hilly states) + ₹12,000 toilet subsidy",
        "description": "Financial grant to build a safe, disaster-resilient pucca house with basic amenities like clean water, toilet, and electricity.",
        "processingTime": "30 - 45 Days",
        "officialPortal": "https://pmayg.dord.gov.in/",
        "documentsRequired": [
          "Aadhaar Card",
          "MGNREGA Job Card",
          "Bank Account Details",
          "Swachh Bharat ID / Affidavit of Kutcha House"
        ],
        "eligibility": {
          "occupations": [
            "farmer",
            "laborer",
            "artisan",
            "woman",
            "senior"
          ],
          "maxIncome": 180000,
          "bplPriority": true
        },
        "bookmarked": false,
        "image": "./assets/schemes/pmay-gramin.jpg"
      },
      {
        "id": "pm-vishwakarma",
        "title": "PM Vishwakarma Scheme",
        "category": "Artisans & Craftsmen",
        "filterTags": [
          "Artisans (Vishwakarma)"
        ],
        "badge": "Artisan Grant",
        "badgeStyle": "bg-amber-100 text-amber-800 border-amber-300",
        "financialBenefit": "₹3,00,000 collateral-free loan at 5% + ₹15,000 toolkit grant + ₹500/day stipend",
        "description": "Holistic support for traditional rural artisans and craftsmen: skills training, toolkit incentive, cheap credit, and brand marketing.",
        "processingTime": "15 - 20 Days",
        "officialPortal": "https://pmvishwakarma.gov.in/",
        "documentsRequired": [
          "Aadhaar Card",
          "Ration Card",
          "Bank Account Details",
          "Artisan Trade Declaration"
        ],
        "eligibility": {
          "occupations": [
            "artisan"
          ],
          "minAge": 18
        },
        "bookmarked": false,
        "image": "./assets/schemes/pm-vishwakarma.jpg"
      },
      {
        "id": "pm-surya-ghar",
        "title": "PM Surya Ghar: Muft Bijli Yojana",
        "category": "Energy & Utilities",
        "filterTags": [
          "Solar & Electricity"
        ],
        "badge": "Zero Bill Solar",
        "badgeStyle": "bg-yellow-100 text-yellow-800 border-yellow-300",
        "financialBenefit": "Up to ₹78,000 direct subsidy + 300 free units electricity per month",
        "description": "Install rooftop solar panels on your village home, eliminate electricity bills, and earn by selling excess power back to the grid.",
        "processingTime": "20 - 30 Days",
        "officialPortal": "https://pmsuryaghar.gov.in/",
        "documentsRequired": [
          "Aadhaar Card",
          "Latest Electricity Bill",
          "Roof Ownership Proof",
          "Bank Passbook"
        ],
        "eligibility": {
          "occupations": [
            "farmer",
            "laborer",
            "artisan",
            "woman",
            "youth",
            "senior",
            "business"
          ]
        },
        "bookmarked": false,
        "image": "./assets/schemes/pm-surya-ghar.jpg"
      },
      {
        "id": "lakhpati-didi",
        "title": "Lakhpati Didi Yojana (DAY-NRLM)",
        "category": "Women Empowerment",
        "filterTags": [
          "Women & Child"
        ],
        "badge": "Women First",
        "badgeStyle": "bg-pink-100 text-pink-800 border-pink-300",
        "financialBenefit": "Interest-free business loans up to ₹5,00,000 + drone/agri tech training",
        "description": "Empowering rural Self Help Group (SHG) women to establish sustainable micro-enterprises and achieve an annual income of ₹1,00,000+.",
        "processingTime": "14 - 21 Days",
        "officialPortal": "https://lakhpatididi.gov.in/",
        "documentsRequired": [
          "Aadhaar Card",
          "SHG Membership ID",
          "Bank Passbook",
          "Micro-Enterprise Plan"
        ],
        "eligibility": {
          "occupations": [
            "woman",
            "artisan",
            "business"
          ],
          "gender": "female"
        },
        "bookmarked": false,
        "image": "./assets/schemes/lakhpati-didi.jpg"
      },
      {
        "id": "sukanya-samriddhi",
        "title": "Sukanya Samriddhi Yojana",
        "category": "Women & Child",
        "filterTags": [
          "Women & Child"
        ],
        "badge": "Girl Child Secure",
        "badgeStyle": "bg-purple-100 text-purple-800 border-purple-300",
        "financialBenefit": "8.2% annual interest (tax-free) + lump-sum maturity corpus for daughter",
        "description": "Small savings scheme backed by Government of India specifically for the education and marriage expenses of girl children.",
        "processingTime": "1 - 3 Days",
        "officialPortal": "https://www.nsiindia.gov.in/",
        "documentsRequired": [
          "Girl Child Birth Certificate",
          "Parent Aadhaar Card",
          "Parent PAN / Address Proof",
          "Passport Size Photos"
        ],
        "eligibility": {
          "occupations": [
            "farmer",
            "laborer",
            "artisan",
            "woman",
            "youth",
            "business"
          ],
          "hasGirlChild": true
        },
        "bookmarked": false,
        "image": "./assets/schemes/sukanya-samriddhi.jpg"
      },
      {
        "id": "pm-kusum",
        "title": "PM-KUSUM (Solar Agricultural Pumps)",
        "category": "Agriculture & Farmers",
        "filterTags": [
          "Agriculture",
          "Solar & Electricity"
        ],
        "badge": "Farmer Subsidy",
        "badgeStyle": "bg-emerald-100 text-emerald-800 border-emerald-300",
        "financialBenefit": "Up to 60% subsidy for solar water pump installation",
        "description": "Get standalone off-grid solar water pumps for irrigation at 60% government subsidy and replace costly diesel pumps.",
        "processingTime": "25 - 40 Days",
        "officialPortal": "https://pmkusum.mnre.gov.in/",
        "documentsRequired": [
          "Aadhaar Card",
          "Land Khasra-Khatauni",
          "Bank Account Passbook",
          "Passport Photo"
        ],
        "eligibility": {
          "occupations": [
            "farmer"
          ],
          "requiresLand": true
        },
        "bookmarked": false,
        "image": "./assets/schemes/pm-kusum.jpg"
      },
      {
        "id": "pmmy-mudra",
        "title": "Pradhan Mantri Mudra Yojana (PMMY)",
        "category": "Livelihood & Business",
        "filterTags": [
          "Artisans (Vishwakarma)"
        ],
        "badge": "Zero Collateral",
        "badgeStyle": "bg-indigo-100 text-indigo-800 border-indigo-300",
        "financialBenefit": "Collateral-free business loans up to ₹20 Lakh (Tarun Plus)",
        "description": "Affordable loans for rural micro-enterprises, dairy booths, grocery shops, repair units, and small transport vehicles without collateral.",
        "processingTime": "10 - 15 Days",
        "officialPortal": "https://www.mudra.org.in/",
        "documentsRequired": [
          "Aadhaar & PAN Card",
          "Business Address Proof",
          "Quotation of Equipment",
          "Bank Statement (6 Months)"
        ],
        "eligibility": {
          "occupations": [
            "artisan",
            "business",
            "youth",
            "woman"
          ],
          "minAge": 18
        },
        "bookmarked": false,
        "image": "./assets/schemes/pmmy-mudra.jpg"
      },
      {
        "id": "jal-jeevan-mission",
        "title": "Jal Jeevan Mission (Har Ghar Jal)",
        "category": "Water & Sanitation",
        "filterTags": [
          "Housing"
        ],
        "badge": "Free Connection",
        "badgeStyle": "bg-cyan-100 text-cyan-800 border-cyan-300",
        "financialBenefit": "100% free potable tap water connection directly into rural household",
        "description": "Guaranteed 55 liters per capita per day of clean, tested drinking water via household tap connection to every rural home.",
        "processingTime": "7 - 14 Days",
        "officialPortal": "https://jaljeevanmission.gov.in/",
        "documentsRequired": [
          "Aadhaar Card",
          "Household Address / Panchayat Verification"
        ],
        "eligibility": {
          "occupations": [
            "farmer",
            "laborer",
            "artisan",
            "woman",
            "youth",
            "senior",
            "business"
          ]
        },
        "bookmarked": false,
        "image": "./assets/schemes/jal-jeevan-mission.jpg"
      },
      {
        "id": "nsap-pension",
        "title": "National Social Assistance Programme (NSAP)",
        "category": "Senior Citizens & Social Welfare",
        "filterTags": [
          "Healthcare"
        ],
        "badge": "Monthly Pension",
        "badgeStyle": "bg-teal-100 text-teal-800 border-teal-300",
        "financialBenefit": "Monthly pension of ₹1,000 - ₹3,000 directly into beneficiary account",
        "description": "Direct financial support for elderly citizens (60+), widows, and persons with severe disabilities living below poverty threshold.",
        "processingTime": "20 - 30 Days",
        "officialPortal": "https://nsap.dord.gov.in/",
        "documentsRequired": [
          "Aadhaar Card",
          "Age / Widow / Disability Certificate",
          "BPL Ration Card",
          "Bank Passbook"
        ],
        "eligibility": {
          "occupations": [
            "senior",
            "woman"
          ],
          "minAge": 60,
          "bplPriority": true
        },
        "bookmarked": false,
        "image": "./assets/schemes/nsap-pension.jpg"
      },
      {
        "id": "pm-ujjwala",
        "title": "Pradhan Mantri Ujjwala Yojana 2.0",
        "category": "Women & Energy",
        "filterTags": [
          "Women & Child"
        ],
        "badge": "Smokefree Village",
        "badgeStyle": "bg-orange-100 text-orange-800 border-orange-300",
        "financialBenefit": "Free LPG connection + 1st cylinder filled free + free stove + ₹300 subsidy per refill",
        "description": "Smokefree kitchens: Free LPG gas connection, safety hose, regulator, gas stove, and first refill for rural women.",
        "processingTime": "3 - 7 Days",
        "officialPortal": "https://www.pmuy.gov.in/",
        "documentsRequired": [
          "Woman Applicant Aadhaar Card",
          "Ration Card / Family Declaration",
          "Bank Account Passbook"
        ],
        "eligibility": {
          "occupations": [
            "woman",
            "laborer",
            "farmer"
          ],
          "gender": "female",
          "bplPriority": true
        },
        "bookmarked": false,
        "image": "./assets/schemes/pm-ujjwala.jpg"
      },
      {
        "id": "atal-pension",
        "title": "Atal Pension Yojana (APY)",
        "category": "Senior Citizen & Pension",
        "filterTags": [
          "Pension",
          "Women"
        ],
        "badge": "Guaranteed Pension",
        "badgeStyle": "bg-blue-100 text-blue-800 border-blue-300",
        "financialBenefit": "₹1,000 - ₹5,000 / month guaranteed pension after age 60",
        "description": "Government-backed pension scheme for unorganized sector workers aged 18–40 with lifelong monthly pension and spouse protection.",
        "processingTime": "Instant Bank Enrollment",
        "officialPortal": "https://www.npscra.nsdl.co.in/scheme-details.php",
        "documentsRequired": [
          "Aadhaar Card",
          "Savings Bank Account",
          "Mobile Number"
        ],
        "eligibility": {
          "occupations": [
            "farmer",
            "laborer",
            "artisan",
            "woman",
            "business"
          ],
          "maxIncome": 500000
        },
        "bookmarked": false,
        "image": "./assets/schemes/atal-pension.jpg"
      },
      {
        "id": "pm-matru-vandana",
        "title": "Pradhan Mantri Matru Vandana Yojana (PMMVY)",
        "category": "Women & Child Welfare",
        "filterTags": [
          "Women",
          "Healthcare"
        ],
        "badge": "Maternity Support",
        "badgeStyle": "bg-pink-100 text-pink-800 border-pink-300",
        "financialBenefit": "₹5,000 - ₹6,000 direct maternity cash support (DBT)",
        "description": "Direct financial assistance for pregnant and lactating mothers for nutrition, safe institutional delivery, and child vaccination.",
        "processingTime": "7 - 15 Days",
        "officialPortal": "https://pmmvy.wcd.gov.in/",
        "documentsRequired": [
          "Aadhaar Card",
          "MCP Mother-Child Card",
          "Bank Account (DBT)"
        ],
        "eligibility": {
          "occupations": [
            "woman"
          ],
          "maxIncome": 500000
        },
        "bookmarked": false,
        "image": "./assets/schemes/pm-matru-vandana.jpg"
      },
      {
        "id": "pm-suraksha-bima",
        "title": "Pradhan Mantri Suraksha Bima Yojana (PMSBY)",
        "category": "Social Security & Insurance",
        "filterTags": [
          "Pension",
          "Healthcare"
        ],
        "badge": "₹20/yr Cover",
        "badgeStyle": "bg-emerald-100 text-emerald-800 border-emerald-300",
        "financialBenefit": "₹2,00,000 accidental death & disability insurance for ₹20 / year",
        "description": "Ultra-low-cost accidental insurance scheme for all bank account holders aged 18–70 with auto-debit renewal.",
        "processingTime": "Instant Coverage",
        "officialPortal": "https://jansuraksha.gov.in/",
        "documentsRequired": [
          "Aadhaar Card",
          "Bank Savings Account"
        ],
        "eligibility": {
          "occupations": [
            "farmer",
            "laborer",
            "artisan",
            "woman",
            "youth",
            "business"
          ],
          "maxIncome": 500000
        },
        "bookmarked": false,
        "image": "./assets/schemes/pm-suraksha-bima.jpg"
      },
      {
        "id": "pm-jan-dhan",
        "title": "Pradhan Mantri Jan Dhan Yojana (PMJDY)",
        "category": "Financial Inclusion & Banking",
        "filterTags": [
          "Business",
          "Women"
        ],
        "badge": "Zero Balance A/C",
        "badgeStyle": "bg-indigo-100 text-indigo-800 border-indigo-300",
        "financialBenefit": "Zero-balance bank account + RuPay card + ₹10,000 overdraft",
        "description": "Universal banking access for rural households with free RuPay debit card, ₹2 Lakh accident cover, and direct DBT subsidies.",
        "processingTime": "1 - 3 Days",
        "officialPortal": "https://pmjdy.gov.in/",
        "documentsRequired": [
          "Aadhaar Card",
          "Passport Photo"
        ],
        "eligibility": {
          "occupations": [
            "farmer",
            "laborer",
            "artisan",
            "woman",
            "youth",
            "senior",
            "business"
          ],
          "maxIncome": 500000
        },
        "bookmarked": false,
        "image": "./assets/schemes/pm-jan-dhan.jpg"
      },
      {
        "id": "pm-svanidhi",
        "title": "PM SVANidhi (Street Vendor Micro-Credit)",
        "category": "Business & Self-Employment",
        "filterTags": [
          "Business",
          "Artisans"
        ],
        "badge": "7% Interest Subsidy",
        "badgeStyle": "bg-amber-100 text-amber-800 border-amber-300",
        "financialBenefit": "Collateral-free working capital loan up to ₹50,000 (7% subsidy)",
        "description": "Affordable working capital loans (₹10,000 to ₹50,000) for village haat & street vendors with digital cashback rewards.",
        "processingTime": "7 - 10 Days",
        "officialPortal": "https://pmsvanidhi.mohua.gov.in/",
        "documentsRequired": [
          "Aadhaar Card",
          "Vending Certificate / LoR",
          "Bank Account"
        ],
        "eligibility": {
          "occupations": [
            "artisan",
            "business",
            "woman"
          ],
          "maxIncome": 400000
        },
        "bookmarked": false,
        "image": "./assets/schemes/pm-svanidhi.jpg"
      },
      {
        "id": "pmgkay-anna",
        "title": "PM Garib Kalyan Anna Yojana (PMGKAY)",
        "category": "Food Security & Ration",
        "filterTags": [
          "Housing",
          "Healthcare"
        ],
        "badge": "Free Ration",
        "badgeStyle": "bg-emerald-100 text-emerald-800 border-emerald-300",
        "financialBenefit": "5 kg free wheat/rice per person every month under NFSA",
        "description": "Free monthly food grains distributed through Fair Price Shops (PDS) with One Nation One Ration Card portability.",
        "processingTime": "Monthly PDS Distribution",
        "officialPortal": "https://nfsa.gov.in/",
        "documentsRequired": [
          "Ration Card",
          "Aadhaar eKYC"
        ],
        "eligibility": {
          "occupations": [
            "farmer",
            "laborer",
            "artisan",
            "woman",
            "senior"
          ],
          "maxIncome": 250000,
          "bplPriority": true
        },
        "bookmarked": false,
        "image": "./assets/schemes/pmgkay-anna.jpg"
      },
      {
        "id": "pm-fasal-bima",
        "title": "Pradhan Mantri Fasal Bima Yojana (PMFBY)",
        "category": "Agriculture & Farmers",
        "filterTags": [
          "Agriculture",
          "Insurance"
        ],
        "badge": "Crop Risk Cover",
        "badgeStyle": "bg-amber-100 text-amber-800 border-amber-300",
        "financialBenefit": "Crop insurance against notified natural risks; farmer premium is capped by crop and season",
        "description": "Crop insurance for notified crops and areas against specified natural risks. Apply within the state and season deadlines and check notified crops with your local agriculture office.",
        "processingTime": "Seasonal; deadlines vary by state",
        "officialPortal": "https://pmfby.gov.in/",
        "documentsRequired": [
          "Aadhaar Card",
          "Bank Account Details",
          "Land Records or Tenancy Documents",
          "Sowing Declaration"
        ],
        "eligibility": {
          "occupations": [
            "farmer"
          ],
          "requiresLand": true
        },
        "bookmarked": false,
        "image": "./assets/schemes/pm-fasal-bima.jpg"
      },
      {
        "id": "kisan-credit-card",
        "title": "Kisan Credit Card (KCC)",
        "category": "Agriculture & Farmers",
        "filterTags": [
          "Agriculture",
          "Credit"
        ],
        "badge": "Affordable Farm Credit",
        "badgeStyle": "bg-blue-100 text-blue-800 border-blue-300",
        "financialBenefit": "Short-term crop loans at concessional rates under the Modified Interest Subvention Scheme",
        "description": "A revolving credit facility for crop production and eligible allied activities. Loan limits, interest benefits, and documents are assessed by the lending bank.",
        "processingTime": "Set by the lending bank",
        "officialPortal": "https://www.pib.gov.in/PressNoteDetails.aspx?ModuleId=3&NoteId=157771&lang=1&reg=48",
        "documentsRequired": [
          "KCC Application",
          "Aadhaar Card",
          "Land Records or Eligible Activity Details",
          "Bank Account Details"
        ],
        "eligibility": {
          "occupations": [
            "farmer"
          ],
          "requiresLand": true
        },
        "bookmarked": false,
        "image": "./assets/schemes/kisan-credit-card.jpg"
      },
      {
        "id": "pmfme",
        "title": "PM Formalisation of Micro Food Processing (PMFME)",
        "category": "Livelihood & Business",
        "filterTags": [
          "Business",
          "Agriculture",
          "Women & Child"
        ],
        "badge": "Food Enterprise Support",
        "badgeStyle": "bg-orange-100 text-orange-800 border-orange-300",
        "financialBenefit": "Eligible individual units may receive 35% credit-linked capital subsidy, up to ₹10 lakh",
        "description": "Credit-linked support, training, and market assistance for eligible micro food processors, including SHGs, FPOs, and cooperatives. Conditions and application status are listed by MoFPI.",
        "processingTime": "Varies by state and application review",
        "officialPortal": "https://www.mofpi.gov.in/schemes/pmfme",
        "documentsRequired": [
          "Aadhaar Card",
          "Business or SHG/FPO Details",
          "Project Report",
          "Bank Loan Documents"
        ],
        "eligibility": {
          "occupations": [
            "artisan",
            "business",
            "woman",
            "farmer"
          ],
          "minAge": 18
        },
        "bookmarked": false,
        "image": "./assets/schemes/pmfme-original.jpg"
      },
      {
        "id": "pm-krishi-sinchayee",
        "title": "Pradhan Mantri Krishi Sinchayee Yojana (PMKSY)",
        "category": "Agriculture & Farmers",
        "filterTags": [
          "Agriculture",
          "Water"
        ],
        "badge": "Irrigation Support",
        "badgeStyle": "bg-cyan-100 text-cyan-800 border-cyan-300",
        "financialBenefit": "Irrigation and water-use-efficiency assistance; benefits vary by component and state",
        "description": "Supports irrigation access and more efficient water use, including micro-irrigation assistance through applicable components. Check current state guidelines and application windows.",
        "processingTime": "Varies by state component",
        "officialPortal": "https://pmksy.gov.in/",
        "documentsRequired": [
          "Aadhaar Card",
          "Land Records",
          "Bank Account Details",
          "State Agriculture or Horticulture Application"
        ],
        "eligibility": {
          "occupations": [
            "farmer"
          ],
          "requiresLand": true
        },
        "bookmarked": false,
        "image": "./assets/schemes/pm-krishi-sinchayee.jpg"
      }
    ],
  "servicesData": {
    "services": [
      {
        "id": "income-certificate",
        "title": "Income Certificate",
        "department": "Revenue & Land Reforms Department",
        "turnaround": "3 to 5 Working Days",
        "fee": "₹15 (CSC Service Charge: ₹20)",
        "officialPortal": "https://serviceonline.gov.in/",
        "portalName": "ServicePlus / e-District Portal",
        "description": "Official legal document testifying applicant's annual family income from all sources, essential for scholarships, fee waivers, and welfare subsidies.",
        "documents": [
          "Aadhaar Card",
          "Self-Declaration Form",
          "Ration Card / Electricity Bill",
          "Salary Slip or Lekhpal Report"
        ],
        "eligibilityNotes": "Valid for 3 years from issue date; requires Tehsildar digital signature.",
        "image": "./assets/services/income-certificate.svg"
      },
      {
        "id": "caste-certificate",
        "title": "Caste / Category Certificate",
        "department": "Social Justice & Empowerment Department",
        "turnaround": "5 to 7 Working Days",
        "fee": "₹15 (CSC Charge: ₹20)",
        "officialPortal": "https://www.india.gov.in/",
        "portalName": "National Portal of India",
        "description": "Proof of belonging to a recognized Scheduled Caste, Scheduled Tribe, Other Backward Class, or Economically Weaker Section for educational reservation and benefits.",
        "documents": [
          "Aadhaar Card",
          "Ration Card",
          "Panchayat Secretary / Ward Report",
          "Passport Photo"
        ],
        "eligibilityNotes": "Verified through local Lekhpal & Gram Panchayat records.",
        "image": "./assets/services/caste-certificate.svg"
      },
      {
        "id": "domicile-certificate",
        "title": "Domicile / Residence Certificate",
        "department": "District Administration & Revenue",
        "turnaround": "3 to 5 Days",
        "fee": "₹15",
        "officialPortal": "https://edistrict.up.gov.in/",
        "portalName": "e-District Citizen Portal",
        "description": "Certifies permanent residence in the village/state, necessary for state government recruitment, residential quotas, and admission in rural colleges.",
        "documents": [
          "Aadhaar Card",
          "Voter ID / Ration Card",
          "Gram Pradhan Residence Verification"
        ],
        "eligibilityNotes": "Requires minimum 3 years of residence proof in the Gram Panchayat.",
        "image": "./assets/services/domicile-certificate.svg"
      },
      {
        "id": "bhulekh-records",
        "title": "Digital Land Records (Bhulekh / Khasra-Khatauni)",
        "department": "Department of Land Records",
        "turnaround": "Instant Real-time Download",
        "fee": "Free online preview / ₹10 for certified digital copy",
        "officialPortal": "https://upbhulekh.gov.in/",
        "portalName": "Bhulekh Official Land Portal",
        "description": "Instantly view, verify, and download digitally signed certified RoR (Record of Rights), land ownership shares, and digitized village cadastral maps.",
        "documents": [
          "Khasra / Gata Number or Khata Number",
          "Village Name"
        ],
        "eligibilityNotes": "Digitally signed Khatauni is legally valid for KCC bank loans and PM-Kisan verification.",
        "image": "./assets/services/bhulekh-records.svg"
      },
      {
        "id": "esanjeevani-clinic",
        "title": "e-Sanjeevani Telemedicine Clinic",
        "department": "Ministry of Health & Family Welfare",
        "turnaround": "Immediate / Scheduled Slot",
        "fee": "100% Free Consultation & e-Prescription",
        "officialPortal": "https://esanjeevani.mohfw.gov.in/",
        "portalName": "e-Sanjeevani National Telemedicine",
        "description": "Free video consultation with government MBBS doctors and medical specialists directly from your phone or village Health & Wellness Kendra.",
        "documents": [
          "Patient Name & Mobile Number",
          "Aadhaar / ABHA Health ID (Optional)"
        ],
        "eligibilityNotes": "OPD hours: 9:00 AM - 4:00 PM daily with free e-Prescription for Jan Aushadhi Kendras.",
        "image": "./assets/services/esanjeevani-clinic.svg"
      },
      {
        "id": "utility-bill-payment",
        "title": "Rural Utility & Electricity Bill Payment",
        "department": "State DISCOM & Jal Sansthan",
        "turnaround": "Instant Receipt with Transaction Ref",
        "fee": "No Extra Fees (Prompt payment rebate up to 1%)",
        "officialPortal": "https://www.uppcl.org/",
        "portalName": "UPPCL / Bharat Connect Official",
        "description": "Pay rural electricity, solar microgrid, and panchayat water bills with 0% extra surcharge via UPI, RuPay, or Cash at CSC.",
        "documents": [
          "Consumer Account / Meter Number",
          "Registered Mobile Number"
        ],
        "eligibilityNotes": "Instant digital receipt with 1% prompt payment rebate.",
        "image": "./assets/services/utility-bill-payment.svg"
      },
      {
        "id": "csc-kiosk-finder",
        "title": "Find Nearest Village CSC Kiosk",
        "department": "CSC e-Governance Services India Limited",
        "turnaround": "Interactive Map & Directory",
        "fee": "Free Directory",
        "officialPortal": "https://csc.gov.in/",
        "portalName": "CSC e-Governance Official Portal",
        "description": "Locate active VLE (Village Level Entrepreneur) kiosks, Pragya Kendras, and banking correspondents in your Gram Panchayat.",
        "documents": [],
        "eligibilityNotes": "Walk-in citizen assistance for Aadhaar, banking, PAN, and certificates.",
        "image": "./assets/services/csc-kiosk-finder.svg"
      },
      {
        "id": "gram-jansunwai",
        "title": "Gram Jansunwai (Citizen Grievance Redressal)",
        "department": "Panchayati Raj & Public Grievance Directorate",
        "turnaround": "Action within 7 Working Days",
        "fee": "100% Free Service",
        "officialPortal": "https://pgportal.gov.in/",
        "portalName": "CPGRAMS / Jansunwai Portal",
        "description": "Submit complaints regarding broken handpumps, power outages, dirty drains, unbuilt toilets, or PDS ration irregularities directly to DM and Panchayat Secretary.",
        "documents": [
          "Citizen Name & Mobile Number",
          "Ward / Location Details",
          "Issue Description"
        ],
        "eligibilityNotes": "Direct escalation to District Magistrate & Panchayat Secretary if unresolved in 7 days.",
        "image": "./assets/services/gram-jansunwai.svg"
      },
      {
        "id": "aadhaar-uidai",
        "title": "Aadhaar Services & e-Aadhaar Download",
        "department": "Unique Identification Authority of India (UIDAI)",
        "turnaround": "Instant e-Aadhaar / 5 Days Update",
        "fee": "Free Online / ₹50 at CSC",
        "officialPortal": "https://myaadhaar.uidai.gov.in/",
        "portalName": "myAadhaar Official UIDAI Portal",
        "description": "Download digital e-Aadhaar PDF, check Aadhaar-bank DBT seeding status, update address, or order PVC Aadhaar card.",
        "documents": [
          "12-Digit Aadhaar Number",
          "Registered Mobile Number (OTP)",
          "Address Proof (for updates)"
        ],
        "eligibilityNotes": "Essential for PM-Kisan, Ayushman Bharat, and MGNREGA DBT payments.",
        "image": "./assets/services/aadhaar-uidai.svg"
      },
      {
        "id": "ration-card-nfsa",
        "title": "Ration Card & PDS Food Grain Portal",
        "department": "Department of Food & Public Distribution (NFSA)",
        "turnaround": "7 to 15 Working Days",
        "fee": "100% Free Govt Service",
        "officialPortal": "https://nfsa.gov.in/",
        "portalName": "NFSA Ration Card Official Portal",
        "description": "Check Ration Card beneficiary list, add/remove family members, track monthly PMGKAY free grain quota, and One Nation One Ration portability.",
        "documents": [
          "Aadhaar Card of Family Members",
          "Head of Family Photo",
          "Residence Proof"
        ],
        "eligibilityNotes": "5kg free food grains per person per month under PMGKAY.",
        "image": "./assets/services/ration-card-nfsa.svg"
      },
      {
        "id": "pm-fasal-bima",
        "title": "PM Fasal Bima Yojana (Crop Insurance)",
        "department": "Ministry of Agriculture & Farmers Welfare",
        "turnaround": "Instant Policy / 15 Days Claim",
        "fee": "1.5% - 2% Farmer Premium",
        "officialPortal": "https://pmfby.gov.in/",
        "portalName": "PMFBY Official Crop Insurance Portal",
        "description": "Protect Kharif and Rabi crops against unseasonal rain, hailstorm, drought, and pests with government-subsidized crop insurance.",
        "documents": [
          "Aadhaar Card",
          "Land Khasra-Khatauni",
          "Sowing Certificate",
          "Bank Passbook"
        ],
        "eligibilityNotes": "Maximum farmer premium is only 2% for Kharif and 1.5% for Rabi crops.",
        "image": "./assets/services/pm-fasal-bima.svg"
      },
      {
        "id": "digilocker-vault",
        "title": "DigiLocker Official Document Vault",
        "department": "Ministry of Electronics & IT (MeitY)",
        "turnaround": "Instant Digital Issuance",
        "fee": "100% Free Govt Locker",
        "officialPortal": "https://www.digilocker.gov.in/",
        "portalName": "DigiLocker Official Portal",
        "description": "Access legally valid digital Aadhaar, PAN, Driving License, Ration Card, Income/Caste certificates, and school marksheets anytime on your phone.",
        "documents": [
          "Aadhaar Number or Mobile Number"
        ],
        "eligibilityNotes": "Documents issued in DigiLocker are legally equivalent to originals under IT Act.",
        "image": "./assets/services/digilocker-vault.svg"
      },
      {
        "id": "enam-mandi",
        "title": "e-NAM Online Mandi & Crop Trading",
        "department": "Small Farmers Agribusiness Consortium (SFAC)",
        "turnaround": "Live Daily Mandi Auctions",
        "fee": "100% Free Farmer Registration",
        "officialPortal": "https://enam.gov.in/web/",
        "portalName": "e-NAM National Agriculture Market",
        "description": "Sell crops directly to buyers across 1,300+ APMC mandis with transparent e-bidding, quality assaying, and direct bank settlement.",
        "documents": [
          "Aadhaar Card",
          "Bank Account & IFSC",
          "Mandi License / Farmer Passbook"
        ],
        "eligibilityNotes": "Get real-time APMC mandi prices and direct online DBT payments.",
        "image": "./assets/services/enam-mandi.svg"
      },
      {
        "id": "soil-health-card",
        "title": "Soil Health Card & Fertilizer Advisory",
        "department": "Department of Agriculture & Farmers Welfare",
        "turnaround": "7 to 14 Days Soil Lab Report",
        "fee": "100% Free Soil Testing",
        "officialPortal": "https://soilhealth.dac.gov.in/",
        "portalName": "Soil Health Card Portal",
        "description": "Check NPK, pH, and micronutrient levels of your farm soil and receive crop-wise balanced fertilizer dosage recommendations.",
        "documents": [
          "Aadhaar Card",
          "Land Khasra Number",
          "Soil Sample ID"
        ],
        "eligibilityNotes": "Helps reduce urea/fertilizer cost by 15-20% while boosting crop yield.",
        "image": "./assets/services/soil-health-card.svg"
      },
      {
        "id": "kcc-agri-loan",
        "title": "Kisan Credit Card (KCC) & Agri Loan Portal",
        "department": "JanSamarth / NABARD & Rural Banks",
        "turnaround": "7 to 14 Working Days",
        "fee": "4% Effective Interest (with prompt subsidy)",
        "officialPortal": "https://www.jansamarth.in/",
        "portalName": "JanSamarth National Credit Portal",
        "description": "Apply online for Kisan Credit Card (KCC), crop loans up to ₹3 Lakh at 4% interest, dairy loans, and fisheries working capital.",
        "documents": [
          "Aadhaar & PAN Card",
          "Land Khatauni",
          "Passport Photo",
          "Bank Account"
        ],
        "eligibilityNotes": "Collateral-free KCC limit up to ₹1.60 Lakh for small & marginal farmers.",
        "image": "./assets/services/kcc-agri-loan.svg"
      },
      {
        "id": "agri-machinery-smam",
        "title": "Farm Machinery & Tractor Subsidy (SMAM)",
        "department": "Sub-Mission on Agricultural Mechanization",
        "turnaround": "15 to 30 Days Subsidy Approval",
        "fee": "40% - 50% Govt Subsidy",
        "officialPortal": "https://agrimachinery.nic.in/",
        "portalName": "SMAM Agri Machinery Portal",
        "description": "Apply for 40-50% subsidy on tractors, rotavators, seed drills, laser land levelers, and Custom Hiring Center (CHC) farm equipment.",
        "documents": [
          "Aadhaar Card",
          "Land Record (Khatauni)",
          "Bank Passbook",
          "Dealer Quotation"
        ],
        "eligibilityNotes": "50% subsidy for SC/ST, women, and small & marginal farmers.",
        "image": "./assets/services/agri-machinery-smam.svg"
      }
    ],
    "kiosks": [
      {
        "id": "CSC-CP-01",
        "name": "Chandpur Digital Seva Kendra",
        "vle": "Ramesh Kumar Verma",
        "address": "Near Panchayat Bhawan, Main Market Road, Chandpur",
        "distance": "0.3 km",
        "timings": "09:00 AM - 06:30 PM (Mon - Sat)",
        "phone": "+91 98765 43210",
        "services": [
          "Aadhaar Print & Update",
          "Income/Caste/Domicile",
          "PM-Kisan eKYC",
          "AePS Banking"
        ]
      },
      {
        "id": "CSC-CP-02",
        "name": "Maa Sharda Pragya Kendra & BC Point",
        "vle": "Sunita Devi",
        "address": "Opposite Primary School, Ward 4, Chandpur",
        "distance": "0.8 km",
        "timings": "09:30 AM - 05:30 PM (Mon - Sat)",
        "phone": "+91 98112 34567",
        "services": [
          "Ujjwala & Ration KYC",
          "Electricity Bill Payment",
          "Ayushman Card",
          "Telemedicine Support"
        ]
      },
      {
        "id": "CSC-RP-03",
        "name": "Rampur Block Jan Suvidha Hub",
        "vle": "Anil Pratap Singh",
        "address": "Block Office Complex, Rampur",
        "distance": "4.2 km",
        "timings": "08:30 AM - 07:00 PM (All Days)",
        "phone": "+91 97654 22110",
        "services": [
          "Bhulekh Certified Copy",
          "Passport & PAN",
          "Mudra Loan Docs",
          "PM Vishwakarma Registration"
        ]
      },
      {
        "id": "CSC-BL-04",
        "name": "Kisan Seva & Banking Correspondent Center",
        "vle": "Pradeep Chauhan",
        "address": "Mandi Road Crossing, Chandpur East",
        "distance": "1.5 km",
        "timings": "09:00 AM - 06:00 PM (Mon - Sat)",
        "phone": "+91 99110 88223",
        "services": [
          "KCC Loan Print",
          "Soil Health Card",
          "Fasal Bima",
          "Pension Life Certificate"
        ]
      }
    ],
    "bhulekhRecords": [
      {
        "khataNo": "00142",
        "khasraNo": "248/2",
        "village": "Chandpur",
        "tehsil": "Rampur",
        "ownerName": "Ramprasad S/O Haricharan",
        "areaHectares": "1.4250",
        "landType": "Irrigated Agricultural (Chahi)",
        "cropSeason": "Rabi - Wheat (Sharbati)",
        "lastVerified": "2026-10-18",
        "encumbrance": "Clear (No Bank Lien)"
      },
      {
        "khataNo": "00219",
        "khasraNo": "315/1",
        "village": "Chandpur",
        "tehsil": "Rampur",
        "ownerName": "Kamla Devi W/O Mahendra",
        "areaHectares": "0.8600",
        "landType": "Irrigated Agricultural (Nahari)",
        "cropSeason": "Rabi - Mustard",
        "lastVerified": "2026-10-22",
        "encumbrance": "KCC Crop Loan ₹45,000 (SBI Rural)"
      },
      {
        "khataNo": "00307",
        "khasraNo": "112",
        "village": "Chandpur",
        "tehsil": "Rampur",
        "ownerName": "Suresh & Mahesh S/O Brijlal",
        "areaHectares": "2.1100",
        "landType": "Irrigated Agricultural (Tubewell)",
        "cropSeason": "Kharif - Paddy / Rabi - Potato",
        "lastVerified": "2026-11-05",
        "encumbrance": "Clear (No Bank Lien)"
      },
      {
        "khataNo": "00418",
        "khasraNo": "409/3",
        "village": "Chandpur",
        "tehsil": "Rampur",
        "ownerName": "Harishankar Patel S/O Ramswaroop",
        "areaHectares": "1.0500",
        "landType": "Irrigated Agricultural (Solar Pump)",
        "cropSeason": "Rabi - Potato & Peas",
        "lastVerified": "2026-11-12",
        "encumbrance": "Clear (No Bank Lien)"
      }
    ],
    "doctors": [
      {
        "name": "Dr. Arvind Mishra (MBBS)",
        "specialty": "General Physician (MBBS)",
        "schedule": "09:30 AM - 01:30 PM",
        "languages": "Hindi, English"
      },
      {
        "name": "Dr. Kavita Sharma (MD)",
        "specialty": "Maternal & Child Care",
        "schedule": "10:00 AM - 02:00 PM",
        "languages": "Hindi, English"
      },
      {
        "name": "Dr. Rajesh Verma (MBBS)",
        "specialty": "Skin & Rural Dermatology",
        "schedule": "02:00 PM - 04:00 PM",
        "languages": "Hindi, English"
      },
      {
        "name": "Dr. Neha Gupta (MD)",
        "specialty": "Diabetes & Blood Pressure",
        "schedule": "11:00 AM - 03:00 PM",
        "languages": "Hindi, English"
      }
    ]
  },
  "courses": [
    {
      "id": "upi-safety",
      "title": "Safe Mobile Banking & UPI Payments",
      "category": "Digital Literacy",
      "officialPortal": "https://www.bhimupi.org.in/",
      "portalName": "BHIM UPI Official Portal",
      "rating": 4.9,
      "duration": "4 Lessons (45 mins)",
      "enrolledCount": 12450,
      "enrolledLabel": "12,450+ Villagers",
      "image": "./assets/upi-course.jpg",
      "description": "Learn how to link your bank account with PhonePe, Google Pay, or BHIM. Understand how to send and receive money safely, pay electricity bills, and never share OTP or UPI PIN with fraudsters.",
      "outcomes": [
        "Understanding UPI PIN vs ATM PIN",
        "How to check bank balance in 5 seconds",
        "Spotting fake lottery and KYC scam calls (Helpline 1930)"
      ],
      "lessons": [
        {
          "title": "1. Linking Bank & Creating UPI ID",
          "duration": "10 mins"
        },
        {
          "title": "2. Scanning QR Codes & Checking Receiver Name",
          "duration": "12 mins"
        },
        {
          "title": "3. Paying Rural Electricity & Water Bills",
          "duration": "11 mins"
        },
        {
          "title": "4. Never Share OTP or Approve Collect Fraud",
          "duration": "12 mins"
        }
      ],
      "quiz": [
        {
          "q": "When receiving money from someone on UPI, do you need to enter your UPI PIN?",
          "options": [
            "Yes, always enter PIN",
            "No, PIN is only required when sending money",
            "Only for amounts above ₹500"
          ],
          "answer": 1
        },
        {
          "q": "Which toll-free helpline should you call immediately if you face cyber or UPI fraud?",
          "options": [
            "108",
            "1930",
            "1551"
          ],
          "answer": 1
        }
      ]
    },
    {
      "id": "drip-irrigation",
      "title": "Modern Drip Irrigation & Solar Pumping",
      "category": "Smart Agriculture",
      "officialPortal": "https://pmksy.gov.in/",
      "portalName": "PMKSY Micro-Irrigation Portal",
      "rating": 4.8,
      "duration": "6 Lessons (2 hours)",
      "enrolledCount": 8920,
      "enrolledLabel": "8,920+ Farmers",
      "image": "./assets/courses/drip-irrigation.svg",
      "description": "Save up to 60% water, increase crop yield by 35%, and minimize weed growth using drip lines and fertigation. Step-by-step guidance on setting up subsidy-backed drip equipment.",
      "outcomes": [
        "Calculating water discharge for crops",
        "Liquid fertilizer mixing in Venturi injectors",
        "Applying for PMKSY Micro-Irrigation & PM-KUSUM subsidies"
      ],
      "lessons": [
        {
          "title": "1. Drip vs Flood Irrigation Water Savings",
          "duration": "18 mins"
        },
        {
          "title": "2. Selecting Lateral Pipes & Emitters",
          "duration": "22 mins"
        },
        {
          "title": "3. Fertigation with Venturi Injector",
          "duration": "25 mins"
        },
        {
          "title": "4. Solar Pump Sizing (2HP - 5HP)",
          "duration": "20 mins"
        }
      ],
      "quiz": [
        {
          "q": "Up to how much irrigation water can drip irrigation save compared to flood irrigation?",
          "options": [
            "Up to 10%",
            "Up to 60%",
            "No savings"
          ],
          "answer": 1
        }
      ]
    },
    {
      "id": "solar-technician",
      "title": "Rural Solar Panel Technician & Rooftop Setup",
      "category": "Vocational Skills",
      "officialPortal": "https://suryamitra.nise.res.in/",
      "portalName": "Suryamitra NISE Official",
      "rating": 4.9,
      "duration": "8 Lessons (3.5 hours)",
      "enrolledCount": 6300,
      "enrolledLabel": "6,300+ Youth",
      "image": "./assets/solar-course.jpg",
      "description": "Become a certified village Surya Mitra technician. Learn how to install 1kW-5kW rooftop solar panels, wire hybrid inverters, maintain lithium batteries, and earn ₹15,000 to ₹30,000 monthly.",
      "outcomes": [
        "Solar cell efficiency and tilt angle calculations",
        "Wiring MC4 connectors and surge protectors (SPD)",
        "Net metering process under PM Surya Ghar"
      ],
      "lessons": [
        {
          "title": "1. Solar PV Basics & Roof Orientation",
          "duration": "25 mins"
        },
        {
          "title": "2. Mounting Structures & Wind Safety",
          "duration": "30 mins"
        },
        {
          "title": "3. DC/AC Wiring, Earthing & SPD Protection",
          "duration": "35 mins"
        },
        {
          "title": "4. Inverter Setup & Battery Maintenance",
          "duration": "30 mins"
        }
      ],
      "quiz": [
        {
          "q": "In India (Northern Hemisphere), which direction should fixed rooftop solar panels face for maximum generation?",
          "options": [
            "North",
            "South",
            "West"
          ],
          "answer": 1
        }
      ]
    },
    {
      "id": "navodaya-guide",
      "title": "Navodaya & Rural Scholarship Exam Guide",
      "category": "School & Youth",
      "officialPortal": "https://navodaya.gov.in/",
      "portalName": "Navodaya Vidyalaya Samiti",
      "rating": 5,
      "duration": "10 Lessons + Mock Tests",
      "enrolledCount": 15800,
      "enrolledLabel": "15,800+ Students",
      "image": "./assets/courses/navodaya-guide.svg",
      "description": "Complete preparation module for JNVST (Jawaharlal Navodaya Vidyalaya Selection Test). Mental ability tricks, arithmetic tests, language comprehension, and solved previous 5-year papers.",
      "outcomes": [
        "100% Free boarding, education, and sports at JNV",
        "Figure matching & spatial reasoning shortcuts",
        "Time management for OMR exam sheets"
      ],
      "lessons": [
        {
          "title": "1. JNVST Exam Pattern & Rural 75% Quota",
          "duration": "15 mins"
        },
        {
          "title": "2. Mental Ability: Odd-Man-Out & Pattern Completion",
          "duration": "28 mins"
        },
        {
          "title": "3. Arithmetic Fractions, Ratio & Percentage",
          "duration": "30 mins"
        },
        {
          "title": "4. Reading Comprehension & Solved Mock Test",
          "duration": "35 mins"
        }
      ],
      "quiz": [
        {
          "q": "What percentage of seats in Jawaharlal Navodaya Vidyalayas are reserved for rural students?",
          "options": [
            "25%",
            "50%",
            "At least 75%"
          ],
          "answer": 2
        }
      ]
    },
    {
      "id": "rural-tailoring",
      "title": "Modern Rural Tailoring & Boutique Business",
      "category": "Vocational Skills",
      "officialPortal": "https://www.skillindiadigital.gov.in/",
      "portalName": "Skill India Digital Hub",
      "rating": 4.9,
      "duration": "7 Lessons (2.5 hours)",
      "enrolledCount": 18400,
      "enrolledLabel": "18,400+ Women",
      "image": "./assets/courses/rural-tailoring.svg",
      "description": "Specially designed for rural women and SHG members: Master garment cutting, sewing blouse/kurti styles, stitching school uniforms, and marketing finished clothes online.",
      "outcomes": [
        "Body measurement accuracy & paper draft cutting",
        "Sewing machine maintenance and motorized pedal setup",
        "Pricing & selling through SHG Haat & WhatsApp"
      ],
      "lessons": [
        {
          "title": "1. Measurement Chart & Paper Pattern Drafting",
          "duration": "22 mins"
        },
        {
          "title": "2. Kurti, Salwar & School Uniform Stitching",
          "duration": "32 mins"
        },
        {
          "title": "3. Machine Tension, Oiling & Needle Care",
          "duration": "18 mins"
        },
        {
          "title": "4. Bulk Uniform Orders & SHG Haat Sales",
          "duration": "20 mins"
        }
      ],
      "quiz": [
        {
          "q": "Which scheme provides a ₹15,000 toolkit grant and low-interest loan for traditional tailors (Darzi)?",
          "options": [
            "PM Vishwakarma Scheme",
            "Jal Jeevan Mission",
            "PM-KUSUM"
          ],
          "answer": 0
        }
      ]
    },
    {
      "id": "vermicomposting",
      "title": "Commercial Vermicomposting & Organic Bio-Pesticides",
      "category": "Smart Agriculture",
      "officialPortal": "https://agriwelfare.gov.in/",
      "portalName": "Ministry of Agriculture & Farmers Welfare",
      "rating": 4.8,
      "duration": "5 Lessons (1.5 hours)",
      "enrolledCount": 7400,
      "enrolledLabel": "7,400+ Farmers",
      "image": "./assets/courses/vermicomposting.svg",
      "description": "Convert crop residue and cow dung into high-value organic black gold (vermicompost). Learn production of Jeevamrit, Neemastra, and certification for organic farming export.",
      "outcomes": [
        "Selecting Eisenia fetida earthworm variety",
        "Moisture and temperature management in compost beds",
        "Packaging & selling 5kg/25kg organic bags"
      ],
      "lessons": [
        {
          "title": "1. Building Shade-Net Vermicompost Beds",
          "duration": "18 mins"
        },
        {
          "title": "2. Eisenia fetida Earthworms & Feeding Ratio",
          "duration": "20 mins"
        },
        {
          "title": "3. Preparing Jeevamrit & Neemastra Bio-Pesticide",
          "duration": "22 mins"
        },
        {
          "title": "4. Harvesting, Sieving & Packaging",
          "duration": "18 mins"
        }
      ],
      "quiz": [
        {
          "q": "Which earthworm species is most commonly used for commercial vermicomposting?",
          "options": [
            "Eisenia fetida (Red Wiggler)",
            "Termite",
            "Silk moth"
          ],
          "answer": 0
        }
      ]
    },
    {
      "id": "csc-vle-operator",
      "title": "Digital Seva (CSC) & Computer Basics (CCC)",
      "category": "Digital Literacy",
      "officialPortal": "https://student.nielit.gov.in/",
      "portalName": "NIELIT CCC / Digital Saksharta",
      "rating": 4.9,
      "duration": "6 Lessons (2.5 hours)",
      "enrolledCount": 11200,
      "enrolledLabel": "11,200+ Youth",
      "image": "./assets/courses/csc-vle-operator.svg",
      "description": "Learn MS Office, Hindi/English typing, e-District certificate filing, DigiLocker, and how to run a village Digital Seva Kendra (CSC).",
      "outcomes": [
        "Operating e-District, Aadhaar & DigiLocker portals",
        "Creating resumes, spreadsheets, and citizen forms"
      ],
      "lessons": [
        {
          "title": "1. Computer Hardware, Windows & File Management",
          "duration": "22 mins"
        },
        {
          "title": "2. Internet Browser Safety & e-District Portals",
          "duration": "28 mins"
        },
        {
          "title": "3. Preparing PDFs, Photo Resizing & Online Uploads",
          "duration": "25 mins"
        },
        {
          "title": "4. NIELIT CCC Exam Practice & Mock Test",
          "duration": "30 mins"
        }
      ],
      "quiz": [
        {
          "q": "Which document locker lets citizens store legally valid digital certificates?",
          "options": [
            "DigiLocker",
            "Calculator",
            "Paint"
          ],
          "answer": 0
        }
      ]
    },
    {
      "id": "dairy-pashu-sakhi",
      "title": "Modern Dairy Farming & Pashu Sakhi Training",
      "category": "Smart Agriculture",
      "officialPortal": "https://dahd.nic.in/",
      "portalName": "Department of Animal Husbandry & Dairying",
      "rating": 4.8,
      "duration": "5 Lessons (1.8 hours)",
      "enrolledCount": 9650,
      "enrolledLabel": "9,650+ Farmers",
      "image": "./assets/courses/dairy-pashu-sakhi.svg",
      "description": "Master clean milk production, balanced cattle feed (TMR), FMD vaccination schedules, and dairy cooperative society management.",
      "outcomes": [
        "Balanced green-fodder & mineral mixture ration",
        "Preventing mastitis & timely livestock vaccination"
      ],
      "lessons": [
        {
          "title": "1. High-Yield Cattle Care & Clean Shed Design",
          "duration": "20 mins"
        },
        {
          "title": "2. Green Fodder, Silage & Mineral Mix Ration",
          "duration": "24 mins"
        },
        {
          "title": "3. Livestock Vaccination & First-Aid Basics",
          "duration": "22 mins"
        },
        {
          "title": "4. KCC Dairy Loan & Cooperative Milk Collection",
          "duration": "20 mins"
        }
      ],
      "quiz": [
        {
          "q": "Which credit card scheme also covers working capital for dairy farmers?",
          "options": [
            "Kisan Credit Card (KCC)",
            "FASTag",
            "Passport Seva"
          ],
          "answer": 0
        }
      ]
    },
    {
      "id": "drone-kisan-pilot",
      "title": "Agri Drone Spraying & Kisan Drone Pilot",
      "category": "Vocational Skills",
      "officialPortal": "https://www.skillindiadigital.gov.in/",
      "portalName": "Skill India / Namo Drone Didi",
      "rating": 5,
      "duration": "6 Lessons (2.2 hours)",
      "enrolledCount": 4850,
      "enrolledLabel": "4,850+ Youth",
      "image": "./assets/courses/drone-kisan-pilot.svg",
      "description": "Train to fly DGCA-certified agricultural drones for nano-urea & pesticide spraying, battery safety, and earning per-acre service fees.",
      "outcomes": [
        "Pre-flight calibration & DGCA Green Zone rules",
        "Spraying 1 acre in 8 minutes with 70% water savings"
      ],
      "lessons": [
        {
          "title": "1. Agri Drone Components & LiPo Battery Safety",
          "duration": "22 mins"
        },
        {
          "title": "2. Flight Controller Calibration & Wind Limits",
          "duration": "25 mins"
        },
        {
          "title": "3. Nano-Urea & Bio-Pesticide Nozzle Calibration",
          "duration": "24 mins"
        },
        {
          "title": "4. Namo Drone Didi & SMAM Subsidy Process",
          "duration": "20 mins"
        }
      ],
      "quiz": [
        {
          "q": "How much time does an agricultural drone typically take to spray 1 acre of crop?",
          "options": [
            "About 7 - 10 minutes",
            "6 hours",
            "2 days"
          ],
          "answer": 0
        }
      ]
    }
  ],
  "employment": {
    "jobs": [
      {
        "id": "job-tractor-operator",
        "title": "Tractor & Combined Harvester Operator",
        "employer": "Shri Kisan Custom Hiring Center (CHC)",
        "officialPortal": "https://www.ncs.gov.in/",
        "portalName": "National Career Service",
        "badge": "Urgent Requirement",
        "postedAgo": "2 days ago",
        "compensation": "₹800 - ₹1,000 / day + Lunch",
        "type": "Daily Wage",
        "womenPriority": false,
        "openings": 3,
        "location": "Rampur Block (within 8 km)",
        "experience": "1+ Year tractor driving",
        "description": "Operate 50HP tractors, rotavators, and seed-drills for Rabi sowing across Chandpur and Rampur clusters. Valid driving license required.",
        "image": "./assets/employment/job-tractor-operator.svg"
      },
      {
        "id": "job-panchayat-deo",
        "title": "Gram Panchayat Assistant / Data Entry Operator",
        "employer": "Gram Panchayat Secretariat",
        "officialPortal": "https://egramswaraj.gov.in/",
        "portalName": "e-GramSwaraj Portal",
        "badge": "Government Contract",
        "postedAgo": "Just now",
        "compensation": "₹12,500 / month",
        "type": "Monthly Salaried",
        "womenPriority": false,
        "openings": 1,
        "location": "Village Panchayat Bhawan",
        "experience": "Fresher / Basic Computer Knowledge",
        "description": "Manage e-GramSwaraj portal entries, birth/death registers, Gram Sabha minutes, and citizen helpdesk at Chandpur Panchayat Bhawan.",
        "image": "./assets/employment/job-panchayat-deo.svg"
      },
      {
        "id": "job-solar-tech",
        "title": "Solar Water Pump & Rooftop Maintenance Tech",
        "employer": "Surya Urja Rural Energy Solutions",
        "officialPortal": "https://suryamitra.nise.res.in/",
        "portalName": "Suryamitra Portal",
        "badge": "High Demand",
        "postedAgo": "3 days ago",
        "compensation": "₹16,000 - ₹22,000 / month + Fuel Allowance",
        "type": "Monthly Salaried",
        "womenPriority": false,
        "openings": 4,
        "location": "District Rural Clusters",
        "experience": "6 Months or ITI / Surya Mitra certified",
        "description": "Install and service rooftop solar systems under PM Surya Ghar and PM-KUSUM solar irrigation pumps across nearby villages.",
        "image": "./assets/employment/job-solar-tech.svg"
      },
      {
        "id": "job-asha-mitra",
        "title": "Village Health & Wellness Mitra (ASHA Facilitator)",
        "employer": "National Health Mission / PHC",
        "officialPortal": "https://nhm.gov.in/",
        "portalName": "National Health Mission",
        "badge": "Women Preferred",
        "postedAgo": "4 days ago",
        "compensation": "₹9,500 / month + Performance Incentives",
        "type": "Monthly Salaried",
        "womenPriority": true,
        "openings": 2,
        "location": "Local Gram Panchayat Sub-Center",
        "experience": "Resident of the same village preferred",
        "description": "Coordinate maternal/child vaccination camps, Ayushman card registration, and e-Sanjeevani tele-consultation support for village families.",
        "image": "./assets/employment/job-asha-mitra.svg"
      },
      {
        "id": "job-polyhouse-supervisor",
        "title": "High-Tech Polyhouse Vegetable Supervisor",
        "employer": "GreenLeaf Organic Farms FPO",
        "officialPortal": "https://www.ncs.gov.in/",
        "portalName": "National Career Service",
        "badge": "Stable Employment",
        "postedAgo": "1 week ago",
        "compensation": "₹14,000 - ₹18,000 / month",
        "type": "Monthly Salaried",
        "womenPriority": false,
        "openings": 2,
        "location": "Village Border (4 km)",
        "experience": "Knowledge of drip irrigation & Dutch roses / colored capsicum",
        "description": "Supervise drip fertigation schedules, humidity control, and grading/packing of greenhouse vegetables for city mandi dispatch.",
        "image": "./assets/employment/job-polyhouse-supervisor.svg"
      },
      {
        "id": "job-pmay-mason",
        "title": "PMAY Pucca House Lead Mason / Mistri",
        "employer": "Gram Panchayat Rural Housing Project",
        "officialPortal": "https://pmayg.dord.gov.in/",
        "portalName": "PMAY-Gramin Portal",
        "badge": "Immediate Joining",
        "postedAgo": "Yesterday",
        "compensation": "₹750 / day",
        "type": "Daily Wage",
        "womenPriority": false,
        "openings": 6,
        "location": "Village Site",
        "experience": "2+ Years bricklaying, plastering & RCC roofing",
        "description": "Construct disaster-resilient PMAY-G pucca houses in Chandpur Ward 2 and Ward 5 with weekly DBT wage settlement.",
        "image": "./assets/employment/job-pmay-mason.svg"
      },
      {
        "id": "job-drone-pilot",
        "title": "Namo Drone Didi & Agri Drone Pilot",
        "employer": "Kisan Sakhi FPO & Drone Hub",
        "officialPortal": "https://www.skillindiadigital.gov.in/",
        "portalName": "Skill India Digital Hub",
        "badge": "Women Preferred",
        "postedAgo": "Today",
        "compensation": "₹15,000 - ₹20,000 / month + Per-Acre Bonus",
        "type": "Monthly Salaried",
        "womenPriority": true,
        "openings": 2,
        "location": "Chandpur & Rampur Block",
        "experience": "DGCA Drone Pilot / SHG Woman Preferred",
        "description": "Operate agricultural spraying drones for nano-urea and crop protection across village farms with per-acre service incentives.",
        "image": "./assets/employment/job-drone-pilot.svg"
      },
      {
        "id": "job-dairy-paravet",
        "title": "Dairy Milk Collection & Pashu Sakhi",
        "employer": "Amrit Gramin Dugdh Utpadak Samiti",
        "officialPortal": "https://dahd.nic.in/",
        "portalName": "National Livestock Mission",
        "badge": "Women Preferred",
        "postedAgo": "1 day ago",
        "compensation": "₹10,500 / month + Milk Testing Incentive",
        "type": "Monthly Salaried",
        "womenPriority": true,
        "openings": 3,
        "location": "Village Dairy Booth (Ward 1-5)",
        "experience": "Basic cattle care & digital lactometer entry",
        "description": "Manage morning/evening milk fat testing, digital farmer payout slips, and basic livestock vaccination coordination.",
        "image": "./assets/employment/job-dairy-paravet.svg"
      },
      {
        "id": "job-fpo-warehouse",
        "title": "Rural Godown & Grain Grading Assistant",
        "employer": "Gramin Kisan Mandi & Warehouse FPO",
        "officialPortal": "https://enam.gov.in/web/",
        "portalName": "e-NAM National Agriculture Market",
        "badge": "Immediate Joining",
        "postedAgo": "2 days ago",
        "compensation": "₹650 / day + Overtime",
        "type": "Daily Wage",
        "womenPriority": false,
        "openings": 5,
        "location": "Mandi Road Cold Storage (2 km)",
        "experience": "Weighing, moisture check & e-NAM packing",
        "description": "Handle digital weighing, moisture assaying, and sack tagging for wheat, mustard, and potato lots at the FPO warehouse.",
        "image": "./assets/employment/job-fpo-warehouse.svg"
      }
    ],
    "mgnregaRecords": [
      {
        "jobCardId": "UP-04-112-001",
        "workerName": "Ramlal Yadav",
        "ward": "Ward 2, Chandpur",
        "financialYear": "2026-27",
        "daysWorked": 64,
        "guaranteedDays": 100,
        "dailyWage": 237,
        "totalEarned": 15168,
        "pendingWages": 1422,
        "currentWorkSite": "Amrit Sarovar Pond Desilting & Bund Strengthening",
        "lastPaymentDate": "2026-11-12",
        "bankStatus": "DBT Linked (Aadhaar Seeded - Gramin Bank)",
        "image": "./assets/employment/mgnrega-amrit-sarovar.svg",
        "officialPortal": "https://nrega.nic.in/",
        "portalName": "MGNREGA Official Portal"
      },
      {
        "jobCardId": "UP-04-112-002",
        "workerName": "Geeta Devi",
        "ward": "Ward 4, Chandpur",
        "financialYear": "2026-27",
        "daysWorked": 78,
        "guaranteedDays": 100,
        "dailyWage": 237,
        "totalEarned": 18486,
        "pendingWages": 0,
        "currentWorkSite": "Panchayat Nursery & Roadside Plantation",
        "lastPaymentDate": "2026-11-18",
        "bankStatus": "DBT Linked (Aadhaar Seeded - SBI)",
        "image": "./assets/employment/mgnrega-plantation.svg",
        "officialPortal": "https://nrega.nic.in/",
        "portalName": "MGNREGA Official Portal"
      },
      {
        "jobCardId": "UP-04-112-003",
        "workerName": "Mohan Singh",
        "ward": "Ward 1, Chandpur",
        "financialYear": "2026-27",
        "daysWorked": 42,
        "guaranteedDays": 100,
        "dailyWage": 237,
        "totalEarned": 9954,
        "pendingWages": 948,
        "currentWorkSite": "Kharif Irrigation Canal Cleaning",
        "lastPaymentDate": "2026-11-08",
        "bankStatus": "DBT Linked (Aadhaar Seeded - PNB)",
        "image": "./assets/employment/mgnrega-canal.svg",
        "officialPortal": "https://nrega.nic.in/",
        "portalName": "MGNREGA Official Portal"
      }
    ],
    "shgProducts": [
      {
        "id": "shg-mustard-oil",
        "name": "Cold-Pressed Kachi Ghani Mustard Oil (1L)",
        "shgGroup": "Kisan Sakhi Mahila SHG",
        "price": 210,
        "unit": "1 Litre Bottle",
        "stock": 45,
        "category": "Farm & Food",
        "badge": "100% Pure Wood-Pressed",
        "image": "./assets/employment/shg-mustard-oil.svg",
        "officialPortal": "https://www.esaras.in/",
        "portalName": "e-Saras DAY-NRLM Official"
      },
      {
        "id": "shg-wild-honey",
        "name": "Raw Forest Multiflora Honey (500g)",
        "shgGroup": "Prakriti Self Help Group",
        "price": 260,
        "unit": "500g Glass Jar",
        "stock": 28,
        "category": "Farm & Food",
        "badge": "GI Verified Quality",
        "image": "./assets/employment/shg-wild-honey.svg",
        "officialPortal": "https://www.esaras.in/",
        "portalName": "e-Saras DAY-NRLM Official"
      },
      {
        "id": "shg-bamboo-basket",
        "name": "Handwoven Bamboo Storage Basket Set",
        "shgGroup": "Vishwakarma Mahila Kala Sangh",
        "price": 340,
        "unit": "Set of 2",
        "stock": 18,
        "category": "Handicrafts",
        "badge": "Eco-Friendly Craft",
        "image": "./assets/employment/shg-bamboo-basket.svg",
        "officialPortal": "https://www.esaras.in/",
        "portalName": "e-Saras DAY-NRLM Official"
      },
      {
        "id": "shg-cotton-kurti",
        "name": "Hand-Embroidered Khadi Cotton Kurti",
        "shgGroup": "Aajeevika Silai Kendra SHG",
        "price": 490,
        "unit": "1 Piece (M / L / XL)",
        "stock": 22,
        "category": "Apparel",
        "badge": "SHG Tailoring",
        "image": "./assets/employment/shg-cotton-kurti.svg",
        "officialPortal": "https://www.kviconline.gov.in/",
        "portalName": "KVIC Khadi India Official"
      },
      {
        "id": "shg-vermicompost",
        "name": "Enriched Organic Vermicompost (10kg Bag)",
        "shgGroup": "Harit Kranti Mahila SHG",
        "price": 150,
        "unit": "10 kg Bag",
        "stock": 80,
        "category": "Agri Inputs",
        "badge": "Zero Chemical",
        "image": "./assets/employment/shg-vermicompost.svg",
        "officialPortal": "https://www.jaivikkheti.in/",
        "portalName": "Jaivik Kheti Official Portal"
      },
      {
        "id": "shg-terracotta-diyas",
        "name": "Hand-Painted Terracotta Diyas & Pots",
        "shgGroup": "Kumhar Samuh SHG",
        "price": 120,
        "unit": "Pack of 12",
        "stock": 60,
        "category": "Handicrafts",
        "badge": "Local Artisan",
        "image": "./assets/employment/shg-terracotta-diyas.svg",
        "officialPortal": "https://pmvishwakarma.gov.in/",
        "portalName": "PM Vishwakarma Artisan Portal"
      }
    ]
  },
  "villageBoard": {
    "village": {
      "name": "Chandpur Gram Panchayat",
      "block": "Rampur Block",
      "stats": {
        "schemesBenefit": "₹5,00,000+",
        "digitalServices": "100% Online",
        "jobOpenings": "100+ Openings",
        "villagersConnected": "54,000+"
      }
    },
    "weather": {
      "current": "28°C, Partly Cloudy (अंशतः बादल)",
      "source": "Indian Meteorological Department (IMD)",
      "advisory": "Optimal window for rabi sowing. No heavy rainfall expected in the next 48 hours. Proceed with field plowing and basal fertilizer application.",
      "forecast": [
        {
          "day": "Today",
          "temp": "28°C / 18°C",
          "condition": "Clear & Sunny"
        },
        {
          "day": "Tomorrow",
          "temp": "27°C / 17°C",
          "condition": "Mild Breeze"
        },
        {
          "day": "Thursday",
          "temp": "29°C / 19°C",
          "condition": "Sunny"
        },
        {
          "day": "Friday",
          "temp": "26°C / 16°C",
          "condition": "Light Sprinkles"
        }
      ]
    },
    "mandiRates": [
      {
        "crop": "Wheat (गेहूं)",
        "variety": "Sharbati / Lokwan",
        "mandi": "Karnal APMC",
        "rate": 2480,
        "change": "+₹35",
        "positive": true,
        "msp": "₹2,275 (MSP)"
      },
      {
        "crop": "Paddy (धान)",
        "variety": "1121 Basmati",
        "mandi": "Taraori APMC",
        "rate": 3920,
        "change": "+₹80",
        "positive": true,
        "msp": "₹2,300 (MSP)"
      },
      {
        "crop": "Mustard (सरसों)",
        "variety": "Yellow Special",
        "mandi": "Alwar Mandi",
        "rate": 5650,
        "change": "-₹25",
        "positive": false,
        "msp": "₹5,650 (MSP)"
      },
      {
        "crop": "Soybean (सोयाबीन)",
        "variety": "JS-9560",
        "mandi": "Indore APMC",
        "rate": 4620,
        "change": "+₹40",
        "positive": true,
        "msp": "₹4,892 (MSP)"
      },
      {
        "crop": "Potato (आलू)",
        "variety": "Chipsona / Pukhraj",
        "mandi": "Agra Mandi",
        "rate": 1240,
        "change": "+₹15",
        "positive": true,
        "msp": "Market Rate"
      },
      {
        "crop": "Tomato (टमाटर)",
        "variety": "Hybrid Red",
        "mandi": "Nashik Mandi",
        "rate": 1850,
        "change": "-₹60",
        "positive": false,
        "msp": "Market Rate"
      },
      {
        "crop": "Cotton (कपास)",
        "variety": "Medium Staple",
        "mandi": "Rajkot APMC",
        "rate": 7200,
        "change": "+₹110",
        "positive": true,
        "msp": "₹7,121 (MSP)"
      }
    ],
    "notices": [
      {
        "id": "notice-gram-sabha",
        "tag": "Urgent Attendance",
        "urgent": true,
        "date": "18 November 2026 at 11:00 AM",
        "title": "Gram Sabha General Meeting - Annual Budget Discussion",
        "summary": "Discussion on road concrete paving, solar street lights installation, and approval of new PMAY-G housing beneficiaries list. Every registered voter adult villager must attend.",
        "venue": "Panchayat Bhawan Community Hall"
      },
      {
        "id": "notice-cattle-camp",
        "tag": "Panchayat Update",
        "urgent": false,
        "date": "15 November 2026 (9:00 AM - 3:00 PM)",
        "title": "Free Cattle Vaccination & Health Camp (Foot & Mouth Disease)",
        "summary": "Veterinary department doctors will administer free FMD vaccination and distribute deworming medicines for all cows and buffaloes.",
        "venue": "Village Primary School Grounds"
      },
      {
        "id": "notice-ration",
        "tag": "Panchayat Update",
        "urgent": false,
        "date": "Active until 25 November 2026",
        "title": "Ration Distribution Schedule for November Month",
        "summary": "Free 5kg food grains per person under PMGKAY. Bring Aadhaar Card for biometric e-POS authentication.",
        "venue": "Fair Price Shop (PDS Kiosk #04)"
      }
    ],
    "helplines": [
      {
        "label": "Ambulance",
        "number": "108",
        "desc": "24/7 Free Medical Emergency"
      },
      {
        "label": "Police SOS",
        "number": "112",
        "desc": "Emergency Police & Rescue"
      },
      {
        "label": "Kisan Advice",
        "number": "1551",
        "desc": "Kisan Call Center"
      },
      {
        "label": "Cyber Fraud",
        "number": "1930",
        "desc": "UPI / Bank Fraud Reporting"
      },
      {
        "label": "Women Helpline",
        "number": "1091",
        "desc": "Women Safety & Support"
      },
      {
        "label": "Fire Brigade",
        "number": "101",
        "desc": "Fire & Crop Fire Rescue"
      },
      {
        "label": "Child Helpline",
        "number": "1098",
        "desc": "Child Welfare Support"
      },
      {
        "label": "Electricity Fault",
        "number": "1912",
        "desc": "Rural Transformer & Line Fault"
      }
    ],
    "farmerFoodPrices": [
      {
        "id": "ff-wheat",
        "item": "Wheat (गेहूं - Sharbati)",
        "category": "Grains & Pulses",
        "mandi": "Karnal APMC",
        "unit": "per kg",
        "livePrice": 25,
        "change": "+₹1/kg",
        "positive": true,
        "note": "₹2,480/Qtl • MSP ₹2,275",
        "officialPortal": "https://enam.gov.in/web/",
        "image": "./assets/food/ff-wheat.svg"
      },
      {
        "id": "ff-rice",
        "item": "Basmati Rice (बासमती चावल)",
        "category": "Grains & Pulses",
        "mandi": "Taraori APMC",
        "unit": "per kg",
        "livePrice": 72,
        "change": "+₹4/kg",
        "positive": true,
        "note": "1121 Grade-A",
        "officialPortal": "https://enam.gov.in/web/",
        "image": "./assets/food/ff-rice.svg"
      },
      {
        "id": "ff-toor",
        "item": "Toor / Arhar Dal (अरहर दाल)",
        "category": "Grains & Pulses",
        "mandi": "Indore Mandi",
        "unit": "per kg",
        "livePrice": 138,
        "change": "+₹5/kg",
        "positive": true,
        "note": "MSP ₹7,550/Qtl",
        "officialPortal": "https://agmarknet.gov.in/",
        "image": "./assets/food/ff-toor.svg"
      },
      {
        "id": "ff-tomato",
        "item": "Fresh Tomato (टमाटर)",
        "category": "Vegetables & Fruits",
        "mandi": "Nashik Mandi",
        "unit": "per kg",
        "livePrice": 24,
        "change": "-₹4/kg",
        "positive": false,
        "note": "Hybrid Red Farm Fresh",
        "officialPortal": "https://agmarknet.gov.in/",
        "image": "./assets/food/ff-tomato.svg"
      },
      {
        "id": "ff-onion",
        "item": "Red Onion (प्याज)",
        "category": "Vegetables & Fruits",
        "mandi": "Lasalgaon APMC",
        "unit": "per kg",
        "livePrice": 32,
        "change": "+₹3/kg",
        "positive": true,
        "note": "Medium Dry Grade",
        "officialPortal": "https://agmarknet.gov.in/",
        "image": "./assets/food/ff-onion.svg"
      },
      {
        "id": "ff-potato",
        "item": "Potato (आलू - Chipsona)",
        "category": "Vegetables & Fruits",
        "mandi": "Agra Mandi",
        "unit": "per kg",
        "livePrice": 18,
        "change": "+₹1/kg",
        "positive": true,
        "note": "Fresh Cold-Store Stock",
        "officialPortal": "https://agmarknet.gov.in/",
        "image": "./assets/food/ff-potato.svg"
      },
      {
        "id": "ff-chilli",
        "item": "Green Chilli (हरी मिर्च)",
        "category": "Vegetables & Fruits",
        "mandi": "Chandpur Haat",
        "unit": "per kg",
        "livePrice": 45,
        "change": "-₹5/kg",
        "positive": false,
        "note": "Daily Morning Harvest",
        "officialPortal": "https://enam.gov.in/web/",
        "image": "./assets/food/ff-chilli.svg"
      },
      {
        "id": "ff-milk",
        "item": "Fresh Buffalo Milk (भैंस का दूध)",
        "category": "Dairy & Farm Produce",
        "mandi": "Village Dairy Booth",
        "unit": "per Litre",
        "livePrice": 64,
        "change": "+₹2/L",
        "positive": true,
        "note": "6.5%+ Fat Tested",
        "officialPortal": "https://dahd.nic.in/",
        "image": "./assets/food/ff-milk.svg"
      },
      {
        "id": "ff-ghee",
        "item": "Pure Desi Cow Ghee (देसी घी)",
        "category": "Dairy & Farm Produce",
        "mandi": "SHG Dairy Kendra",
        "unit": "per kg",
        "livePrice": 620,
        "change": "+₹15/kg",
        "positive": true,
        "note": "Bilona Traditional",
        "officialPortal": "https://www.esaras.in/",
        "image": "./assets/food/ff-ghee.svg"
      },
      {
        "id": "ff-oil",
        "item": "Kachi Ghani Mustard Oil (सरसों तेल)",
        "category": "Dairy & Farm Produce",
        "mandi": "Alwar Mandi",
        "unit": "per Litre",
        "livePrice": 155,
        "change": "-₹5/L",
        "positive": false,
        "note": "Cold-Pressed Pure",
        "officialPortal": "https://enam.gov.in/web/",
        "image": "./assets/food/ff-oil.svg"
      },
      {
        "id": "ff-jaggery",
        "item": "Organic Jaggery / Gud (गुड़)",
        "category": "Dairy & Farm Produce",
        "mandi": "Muzaffarnagar Mandi",
        "unit": "per kg",
        "livePrice": 48,
        "change": "+₹2/kg",
        "positive": true,
        "note": "Chemical-Free Cane Gud",
        "officialPortal": "https://enam.gov.in/web/",
        "image": "./assets/food/ff-jaggery.svg"
      },
      {
        "id": "ff-banana",
        "item": "Fresh Banana (केला - Robusta)",
        "category": "Vegetables & Fruits",
        "mandi": "Bhusawal Fruit Mandi",
        "unit": "per Dozen",
        "livePrice": 40,
        "change": "+₹3/doz",
        "positive": true,
        "note": "Farm Gate Harvest",
        "officialPortal": "https://agmarknet.gov.in/",
        "image": "./assets/food/ff-banana.svg"
      },
      {
        "id": "ff-apple",
        "item": "Fresh Apple (सेब - Himachal)",
        "category": "Vegetables & Fruits",
        "mandi": "Azadpur Fruit Mandi",
        "unit": "per kg",
        "livePrice": 110,
        "change": "-₹8/kg",
        "positive": false,
        "note": "A-Grade Orchard Box",
        "officialPortal": "https://agmarknet.gov.in/",
        "image": "./assets/food/ff-apple.svg"
      },
      {
        "id": "ff-curd",
        "item": "Farm Fresh Curd / Dahi (दही)",
        "category": "Dairy & Farm Produce",
        "mandi": "Village Dairy Booth",
        "unit": "per kg",
        "livePrice": 75,
        "change": "+₹3/kg",
        "positive": true,
        "note": "Pure Matka Curd",
        "officialPortal": "https://dahd.nic.in/",
        "image": "./assets/food/ff-curd.svg"
      },
      {
        "id": "ff-honey",
        "item": "Raw Forest Honey (शहद)",
        "category": "Dairy & Farm Produce",
        "mandi": "SHG Haat Kendra",
        "unit": "per kg",
        "livePrice": 320,
        "change": "+₹10/kg",
        "positive": true,
        "note": "GI Multiflora Pure",
        "officialPortal": "https://www.esaras.in/",
        "image": "./assets/food/ff-honey.svg"
      }
    ]
  },
  "translations": {
    "en": {
      "tagline": "Digital Village, Prosperous Village",
      "nav": [
        "Home",
        "Govt Schemes",
        "Digital Services",
        "Education & Skills",
        "Jobs & SHG Haat",
        "Village Board"
      ],
      "heroBadge": "डिजिटल गाँव, समृद्ध किसान, सशक्त परिवार",
      "heroTitle": "Empowering Rural India with Digital Bridges",
      "heroSubtitle": "Direct access to government schemes, certified digital services, vocational training, and local rural employment for every villager.",
      "ctaSchemes": "Check Scheme Eligibility",
      "ctaServices": "Access CSC Services",
      "ctaJobs": "Explore Local Jobs",
      "secSchemes": "Government Welfare Schemes & Subsidies",
      "secServices": "Gram Suvidha Kendra (CSC Online Portal)",
      "secEducation": "Rural Education & Skill Development Portal",
      "secEmployment": "Rural Livelihoods, MGNREGA & Artisan Haat",
      "secNotices": "Gram Panchayat Bulletin & Mandi Bhav"
    },
    "hi": {
      "tagline": "डिजिटल गाँव, समृद्ध गाँव",
      "nav": [
        "होम",
        "सरकारी योजनाएं",
        "डिजिटल सेवाएं",
        "शिक्षा एवं कौशल",
        "रोजगार व SHG हाट",
        "ग्राम बोर्ड"
      ],
      "heroBadge": "डिजिटल गाँव, समृद्ध किसान, सशक्त परिवार",
      "heroTitle": "डिजिटल सेतु से ग्रामीण भारत का सशक्तिकरण",
      "heroSubtitle": "प्रत्येक ग्रामीण के लिए सरकारी योजनाओं, प्रमाणित डिजिटल सेवाओं, व्यावसायिक प्रशिक्षण और स्थानीय रोजगार तक सीधी पहुंच।",
      "ctaSchemes": "योजना पात्रता जांचें",
      "ctaServices": "CSC सेवाएं प्राप्त करें",
      "ctaJobs": "स्थानीय रोजगार देखें",
      "secSchemes": "सरकारी कल्याणकारी योजनाएं एवं सब्सिडी",
      "secServices": "ग्राम सुविधा केंद्र (CSC ऑनलाइन पोर्टल)",
      "secEducation": "ग्रामीण शिक्षा एवं कौशल विकास पोर्टल",
      "secEmployment": "ग्रामीण आजीविका, मनरेगा एवं कारीगर हाट",
      "secNotices": "ग्राम पंचायत बुलेटिन एवं मंडी भाव"
    },
    "mr": {
      "tagline": "डिजिटल गाव, समृद्ध गाव",
      "nav": [
        "मुख्यपृष्ठ",
        "सरकारी योजना",
        "डिजिटल सेवा",
        "शिक्षण व कौशल्य",
        "रोजगार व SHG हाट",
        "ग्राम फलक"
      ],
      "heroBadge": "डिजिटल गाव, समृद्ध शेतकरी, सक्षम कुटुंब",
      "heroTitle": "डिजिटल सेतूद्वारे ग्रामीण भारताचे सक्षमीकरण",
      "heroSubtitle": "प्रत्येक ग्रामस्थासाठी सरकारी योजना, प्रमाणित डिजिटल सेवा, व्यावसायिक प्रशिक्षण आणि स्थानिक रोजगाराची थेट सोय.",
      "ctaSchemes": "योजना पात्रता तपासा",
      "ctaServices": "CSC सेवा वापरा",
      "ctaJobs": "स्थानिक रोजगार पहा",
      "secSchemes": "शासकीय कल्याणकारी योजना व अनुदान",
      "secServices": "ग्राम सुविधा केंद्र (CSC पोर्टल)",
      "secEducation": "ग्रामीण शिक्षण व कौशल्य विकास पोर्टल",
      "secEmployment": "ग्रामीण रोजगार, मनरेगा व कारागीर हाट",
      "secNotices": "ग्रामपंचायत सूचना व बाजारभाव"
    },
    "te": {
      "tagline": "డిజిటల్ గ్రామం, సమృద్ధ గ్రామం",
      "nav": [
        "హోమ్",
        "ప్రభుత్వ పథకాలు",
        "డిజిటల్ సేవలు",
        "విద్య & నైపుణ్యం",
        "ఉద్యోగాలు & SHG హాట్",
        "గ్రామ బోర్డు"
      ],
      "heroBadge": "డిజిటల్ గ్రామం, సమృద్ధ రైతు, శక్తివంతమైన కుటుంబం",
      "heroTitle": "డిజిటల్ వారధితో గ్రామీణ భారత్ సాధికారత",
      "heroSubtitle": "ప్రతి గ్రామస్థునికి ప్రభుత్వ పథకాలు, డిజిటల్ సేవలు, నైపుణ్య శిక్షణ మరియు స్థానిక ఉపాధికి నేరుగా అవకాశం.",
      "ctaSchemes": "పథక అర్హత చూడండి",
      "ctaServices": "CSC సేవలు పొందండి",
      "ctaJobs": "స్థానిక ఉద్యోగాలు చూడండి",
      "secSchemes": "ప్రభుత్వ సంక్షేమ పథకాలు & రాయితీలు",
      "secServices": "గ్రామ సువిధ కేంద్రం (CSC పోర్టల్)",
      "secEducation": "గ్రామీణ విద్య & నైపుణ్య అభివృద్ధి పోర్టల్",
      "secEmployment": "గ్రామీణ ఉపాధి, ఉపాధి హామీ & SHG హాట్",
      "secNotices": "గ్రామ పంచాయతీ బులెటిన్ & మార్కెట్ ధరలు"
    },
    "ta": {
      "tagline": "டிஜிட்டல் கிராமம், வளமான கிராமம்",
      "nav": [
        "முகப்பு",
        "அரசு திட்டங்கள்",
        "டிஜிட்டல் சேவைகள்",
        "கல்வி & திறன்",
        "வேலை & SHG சந்தை",
        "கிராம பலகை"
      ],
      "heroBadge": "டிஜிட்டல் கிராமம், வளமான விவசாயி, வலுவான குடும்பம்",
      "heroTitle": "டிஜிட்டல் பாலம் மூலம் கிராமப்புற இந்தியாவை வலுப்படுத்துதல்",
      "heroSubtitle": "அரசு நலத்திட்டங்கள், டிஜிட்டல் சான்றிதழ்கள், திறன் பயிற்சி மற்றும் உள்ளூர் வேலைவாய்ப்புகளை நேரடியாகப் பெறுங்கள்.",
      "ctaSchemes": "திட்ட தகுதியை சரிபார்க்கவும்",
      "ctaServices": "CSC சேவைகளைப் பெறுக",
      "ctaJobs": "உள்ளூர் வேலைகளைப் பார்க்க",
      "secSchemes": "அரசு நலத்திட்டங்கள் & மானியங்கள்",
      "secServices": "கிராம சேவை மையம் (CSC போர்டல்)",
      "secEducation": "கிராமப்புற கல்வி & திறன் மேம்பாடு",
      "secEmployment": "கிராமப்புற வேலைவாய்ப்பு & SHG சந்தை",
      "secNotices": "கிராம பஞ்சாயத்து அறிவிப்பு & சந்தை விலை"
    },
    "bn": {
      "tagline": "ডিজিটাল গ্রাম, সমৃদ্ধ গ্রাম",
      "nav": [
        "হোম",
        "সরকারি প্রকল্প",
        "ডিজিটাল পরিষেবা",
        "শিক্ষা ও দক্ষতা",
        "কর্মসংস্থান ও SHG হাট",
        "গ্রাম বোর্ড"
      ],
      "heroBadge": "ডিজিটাল গ্রাম, সমৃদ্ধ কৃষক, সশক্ত পরিবার",
      "heroTitle": "ডিজিটাল সেতুবন্ধনে গ্রামীণ ভারতের ক্ষমতায়ন",
      "heroSubtitle": "প্রতিটি গ্রামবাসীর জন্য সরকারি প্রকল্প, ডিজিটাল পরিষেবা, বৃত্তিমূলক প্রশিক্ষণ ও স্থানীয় কর্মসংস্থানের সরাসরি সুযোগ।",
      "ctaSchemes": "প্রকল্পের যোগ্যতা যাচাই",
      "ctaServices": "CSC পরিষেবা নিন",
      "ctaJobs": "স্থানীয় কাজ দেখুন",
      "secSchemes": "সরকারি কল্যাণমূলক প্রকল্প ও ভর্তুকি",
      "secServices": "গ্রাম সুবিধা কেন্দ্র (CSC পোর্টাল)",
      "secEducation": "গ্রামীণ শিক্ষা ও দক্ষতা উন্নয়ন পোর্টাল",
      "secEmployment": "গ্রামীণ জীবিকা, মনরেগা ও কারিগর হাট",
      "secNotices": "গ্রাম পঞ্চায়েত বুলেটিন ও মান্ডি দর"
    }
  },
  "bills": [
    {
      "consumerNo": "UPCL-101",
      "holderName": "Ramprasad Yadav",
      "village": "Chandpur Ward 2",
      "billType": "Rural Domestic Electricity",
      "billingMonth": "November 2026",
      "units": 92,
      "amountDue": 485,
      "dueDate": "2026-12-05",
      "status": "Unpaid"
    },
    {
      "consumerNo": "UPCL-102",
      "holderName": "Sunita Devi",
      "village": "Chandpur Ward 4",
      "billType": "Solar Microgrid & Water",
      "billingMonth": "November 2026",
      "units": 60,
      "amountDue": 240,
      "dueDate": "2026-12-05",
      "status": "Unpaid"
    },
    {
      "consumerNo": "UPCL-103",
      "holderName": "Suresh Kumar",
      "village": "Chandpur Ward 1",
      "billType": "Agricultural Tubewell Connection",
      "billingMonth": "November 2026",
      "units": 180,
      "amountDue": 910,
      "dueDate": "2026-12-07",
      "status": "Unpaid"
    }
  ],
  "submissions": {
    "applications": [
      {
        "refId": "GS-2026-1001",
        "type": "scheme",
        "itemId": "pm-kisan",
        "itemTitle": "PM-Kisan Samman Nidhi",
        "applicantName": "Ramprasad Yadav",
        "phone": "9876500111",
        "village": "Chandpur Ward 2",
        "status": "Approved - Installment Queued",
        "submittedAt": "2026-11-10T09:15:00.000Z",
        "remarks": "Land record Khasra 248/2 & Aadhaar DBT verified."
      },
      {
        "refId": "GS-2026-1002",
        "type": "service",
        "itemId": "income-certificate",
        "itemTitle": "Income Certificate",
        "applicantName": "Priya Kumari",
        "phone": "9876500222",
        "village": "Chandpur Ward 4",
        "status": "Under Tehsildar Review",
        "submittedAt": "2026-11-24T11:30:00.000Z",
        "remarks": "Lekhpal verification completed; digital signature pending."
      },
      {
        "refId": "GS-2026-1003",
        "type": "job",
        "itemId": "job-solar-tech",
        "itemTitle": "Solar Water Pump & Rooftop Maintenance Tech",
        "applicantName": "Vikash Kumar",
        "phone": "9876500333",
        "village": "Rampur Block",
        "status": "Shortlisted for Interview",
        "submittedAt": "2026-11-26T14:20:00.000Z",
        "remarks": "Interview at Block CSC Hub on 02 Dec 2026 at 10:30 AM."
      }
    ],
    "grievances": [
      {
        "refId": "JNS-2026-501",
        "citizenName": "Harishankar Patel",
        "phone": "9876500444",
        "ward": "Ward 3, Chandpur",
        "category": "Broken Handpump",
        "description": "India Mark-II handpump near Primary School gate is jammed for 3 days.",
        "status": "Assigned to Jal Nigam Mechanic",
        "sla": "7 Working Days",
        "submittedAt": "2026-11-25T08:45:00.000Z"
      }
    ],
    "appointments": [
      {
        "refId": "ESJ-2026-301",
        "patientName": "Savitri Devi",
        "age": 54,
        "phone": "9876500555",
        "specialty": "General Physician (MBBS)",
        "preferredSlot": "10:00 AM - 11:00 AM",
        "symptoms": "Seasonal fever and joint pain",
        "status": "Slot Confirmed",
        "submittedAt": "2026-11-29T10:00:00.000Z"
      }
    ],
    "shgOrders": [],
    "certificates": []
  }
};

  function getDb() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        // Always refresh static catalog URLs/metadata from SEED while keeping user submissions & bookmarks
        const bookmarkedIds = new Set((parsed.schemes || []).filter((s) => s.bookmarked).map((s) => s.id));
        const fresh = JSON.parse(JSON.stringify(SEED));
        fresh.schemes.forEach((s) => {
          if (parsed.schemes) s.bookmarked = bookmarkedIds.has(s.id);
        });
        if (parsed.submissions) fresh.submissions = parsed.submissions;
        if (parsed.bills) fresh.bills = parsed.bills;
        return fresh;
      }
    } catch {
      // Ignore storage errors and return cloned seed
    }
    const fresh = JSON.parse(JSON.stringify(SEED));
    saveDb(fresh);
    return fresh;
  }

  function saveDb(db) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch {
      // Ignore quota errors
    }
  }

  function makeRef(prefix) {
    return prefix + "-2026-" + Math.floor(1000 + Math.random() * 9000);
  }

  function evaluateEligibility(profile, schemes) {
    const occ = String(profile.occupation || "").toLowerCase();
    const income = Number(profile.annualIncome || 0);
    const age = Number(profile.age || 0);
    const hasLand = Boolean(profile.hasLand);
    const gender = String(profile.gender || "").toLowerCase();
    const hasBpl = Boolean(profile.bplCard);
    const hasGirlChild = Boolean(profile.hasGirlChild);

    return schemes
      .map((scheme) => {
        const rules = scheme.eligibility || {};
        const reasons = [];
        if (rules.occupations && occ && !rules.occupations.includes(occ)) return null;
        if (rules.requiresLand && !hasLand) return null;
        if (rules.gender && gender && rules.gender !== gender) return null;
        if (rules.minAge && age && age < rules.minAge) return null;
        if (rules.maxIncome && income > 0 && income > rules.maxIncome) return null;
        if (rules.hasGirlChild && !hasGirlChild) return null;

        if (rules.occupations && occ) reasons.push("Matches " + occ + " category");
        if (rules.requiresLand && hasLand) reasons.push("Landholding farmer eligible");
        if (rules.bplPriority && hasBpl) reasons.push("BPL / Ration card priority");
        if (rules.hasGirlChild && hasGirlChild) reasons.push("Eligible for girl child savings");
        if (!reasons.length) reasons.push("Open to all rural households");
        return { ...scheme, matchReasons: reasons };
      })
      .filter(Boolean);
  }

  function answerAssistant(question, db) {
    const raw = String(question || "").trim();
    const q = raw.toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu, " ").replace(/\s+/g, " ").trim();
    if (!q || /^(hi|hello|hey|namaste|help)$/i.test(q)) {
      return {
        reply: "Namaste! Ask me about PM-Kisan, Ayushman Bharat, Mandi rates, Bhulekh land records, CSC certificates, MGNREGA, weather, or village jobs.",
        matches: [],
      };
    }
    if (q.includes("weather") || q.includes("mausam") || q.includes("temperature") || q.includes("rain") || q.includes("forecast")) {
      const w = (db.villageBoard && db.villageBoard.weather) || {};
      const defLoc = (db.villageBoard && db.villageBoard.defaultLocation) || {};
      const place = [defLoc.locality, defLoc.district || defLoc.state].filter(Boolean).join(", ") || "Village";
      const tempCond = defLoc.tempC !== undefined ? Math.round(defLoc.tempC) + "°C, " + (defLoc.condition || "Clear Sky") : (w.current || w.temperature || "28°C, Partly Cloudy");
      const advisory = defLoc.advisory || w.advisory || "";
      return {
        reply: ("Weather (" + place + "): " + tempCond + ". " + advisory).trim(),
        matches: [],
      };
    }
    const stopWords = new Set(["what", "when", "where", "which", "who", "whom", "whose", "why", "how", "the", "and", "for", "with", "from", "that", "this", "tell", "about", "give", "show", "please", "can", "you", "are", "was", "will"]);
    const shortAllowed = new Set(["pm", "ai", "up"]);
    const tokens = q.split(/\s+/).filter((t) => (t.length > 2 || shortAllowed.has(t)) && !stopWords.has(t));
    const hyphenQ = q.replace(/\s+/g, "-");
    const score = (title, body = "") => {
      const tLower = String(title || "").toLowerCase();
      const bLower = String(body || "").toLowerCase();
      let total = tokens.reduce((acc, tok) => acc + (tLower.includes(tok) ? 2 : 0) + (bLower.includes(tok) ? 1 : 0), 0);
      if (q.length > 2 && (tLower.includes(q) || tLower.includes(hyphenQ))) total += 4;
      return total;
    };
    const candidates = [
      ...db.schemes.map((s) => ({ type: "Scheme", title: s.title, detail: s.financialBenefit + " (Processing: " + s.processingTime + ")", officialPortal: s.officialPortal, score: score(s.title, s.category + " " + s.description + " " + s.financialBenefit + " scheme yojana") })),
      ...db.servicesData.services.map((s) => ({ type: "CSC Service", title: s.title, detail: s.fee + " | " + s.turnaround, officialPortal: s.officialPortal, score: score(s.title, s.department + " " + s.description + " service certificate") })),
      ...db.courses.map((c) => ({ type: "Course", title: c.title, detail: c.category + " • " + c.duration, officialPortal: c.officialPortal, score: score(c.title, c.category + " " + c.description + " course training") })),
      ...db.employment.jobs.map((j) => ({ type: "Rural Job", title: j.title, detail: j.compensation + " • " + j.location, officialPortal: j.officialPortal, score: score(j.title, j.employer + " " + j.location + " " + j.description + " job jobs work opening") })),
      ...(db.employment.mgnregaRecords || []).map((r) => ({ type: "MGNREGA", title: r.workerName + " (" + r.jobCardId + ")", detail: r.daysWorked + "/" + r.guaranteedDays + " Days • Daily Wage ₹" + r.dailyWage + " • " + r.currentWorkSite, officialPortal: "https://nrega.nic.in/", score: score("mgnrega nrega " + r.jobCardId + " " + r.workerName, "wage job card " + r.currentWorkSite) })),
      ...db.villageBoard.mandiRates.map((m) => ({ type: "Mandi Rate", title: m.crop + " (" + m.mandi + ")", detail: "₹" + m.rate + "/Qtl (" + m.change + ") • " + m.msp, score: score(m.crop, "mandi rate price cost " + m.mandi + " " + (m.variety || "")) })),
      ...db.villageBoard.notices.map((n) => ({ type: "Village Notice", title: n.title, detail: n.date + " @ " + n.venue, score: score(n.title, n.summary + " notice sabha ration") })),
      ...db.employment.shgProducts.map((p) => ({ type: "SHG Haat", title: p.name, detail: "₹" + p.price + " (" + p.shgGroup + ")", score: score(p.name, p.shgGroup + " " + p.category + " shg") })),
    ].filter((i) => i.score > 0).sort((a, b) => b.score - a.score).slice(0, 4);

    if (q.includes("csc") || q.includes("kiosk") || q.includes("center")) {
      const kiosks = (db.servicesData && db.servicesData.kiosks) || [];
      if (kiosks.length) {
        return {
          reply: "Nearest CSC Kiosk: " + kiosks[0].name + " (" + kiosks[0].address + ", " + kiosks[0].timings + ", Ph: " + kiosks[0].phone + ").",
          matches: candidates,
        };
      }
    }

    if (q.includes("emergency") || q.includes("sos") || q.includes("ambulance") || q.includes("police")) {
      return {
        reply: "24/7 Emergency Helplines: Ambulance 108, Police SOS 112, Kisan Call Center 1551, Cyber Fraud 1930.",
        matches: candidates,
      };
    }

    if (!candidates.length) {
      return { reply: "Try asking about 'PM-Kisan', 'wheat mandi rate', 'income certificate', 'solar', or 'MGNREGA'.", matches: [] };
    }
    return { reply: candidates[0].type + ": " + candidates[0].title + " — " + candidates[0].detail, matches: candidates };
  }

  function handle(rawUrl, options = {}) {
    const db = getDb();
    const parsed = new URL(rawUrl, "http://localhost");
    const pathname = parsed.pathname;
    const method = String(options.method || "GET").toUpperCase();
    const body = options.body ? (typeof options.body === "string" ? JSON.parse(options.body) : options.body) : {};

    if (method === "GET" && pathname === "/api/bootstrap") {
      return {
        schemes: db.schemes,
        servicesData: db.servicesData,
        courses: db.courses,
        employment: db.employment,
        villageBoard: db.villageBoard,
        translations: db.translations,
        bills: db.bills,
      };
    }

    if (method === "GET" && pathname === "/api/submissions") return db.submissions;

    if (method === "GET" && pathname === "/api/bills") {
      const q = (parsed.searchParams.get("consumerNo") || "").trim().toLowerCase();
      return { bills: q ? db.bills.filter((b) => b.consumerNo.toLowerCase().includes(q)) : db.bills };
    }

    if (method === "POST" && pathname === "/api/bill-pay") {
      const cNo = String(body.consumerNo || "").trim().toLowerCase();
      const bill = db.bills.find((b) => b.consumerNo.toLowerCase() === cNo);
      if (!bill) throw new Error("Consumer number not found (try UPCL-101, UPCL-102, UPCL-103)");
      if (bill.status === "Paid") throw new Error("Bill " + bill.consumerNo + " is already paid (" + bill.receiptId + ")");
      const rebate = Math.round(bill.amountDue * 0.01);
      const paidAmount = Math.max(0, bill.amountDue - rebate);
      const receiptId = makeRef("BILL");
      bill.status = "Paid";
      bill.paidAt = new Date().toISOString();
      bill.paymentMode = body.paymentMode || "UPI";
      bill.receiptId = receiptId;
      bill.paidAmount = paidAmount;
      saveDb(db);
      return { bill, rebate, paidAmount, receiptId };
    }

    const bmMatch = pathname.match(/^\/api\/schemes\/([^/]+)\/bookmark$/);
    if (method === "POST" && bmMatch) {
      const id = decodeURIComponent(bmMatch[1]);
      const scheme = db.schemes.find((s) => s.id === id);
      if (!scheme) throw new Error("Scheme not found");
      scheme.bookmarked = !scheme.bookmarked;
      saveDb(db);
      return { id: scheme.id, bookmarked: scheme.bookmarked };
    }

    if (method === "POST" && pathname === "/api/eligibility") {
      const eligible = evaluateEligibility(body, db.schemes);
      return { count: eligible.length, schemes: eligible };
    }

    if (method === "GET" && pathname === "/api/services") {
      const khasra = (parsed.searchParams.get("khasra") || "").trim().toLowerCase();
      const owner = (parsed.searchParams.get("owner") || "").trim().toLowerCase();
      const bhulekhRecords = db.servicesData.bhulekhRecords.filter((r) => {
        const mk = !khasra || r.khasraNo.toLowerCase().includes(khasra) || r.khataNo.toLowerCase().includes(khasra);
        const mo = !owner || r.ownerName.toLowerCase().includes(owner);
        return mk && mo;
      });
      return { services: db.servicesData.services, kiosks: db.servicesData.kiosks, bhulekhRecords, doctors: db.servicesData.doctors || [] };
    }

    if (method === "GET" && pathname === "/api/applications") {
      const ref = (parsed.searchParams.get("ref") || "").trim().toLowerCase();
      const phone = (parsed.searchParams.get("phone") || "").trim();
      return {
        applications: db.submissions.applications.filter((a) => (!ref || a.refId.toLowerCase() === ref) && (!phone || a.phone === phone)),
      };
    }

    if (method === "POST" && pathname === "/api/applications") {
      if (!body.applicantName || !body.phone || !body.itemTitle) throw new Error("applicantName, phone, and itemTitle are required");
      const record = {
        refId: makeRef("GS"),
        type: body.type || "service",
        itemId: body.itemId || "general",
        itemTitle: String(body.itemTitle).trim(),
        applicantName: String(body.applicantName).trim(),
        phone: String(body.phone).trim(),
        village: String(body.village || "Chandpur Gram Panchayat").trim(),
        notes: String(body.notes || "").trim(),
        status: "Submitted - Pending CSC Verification",
        submittedAt: new Date().toISOString(),
        remarks: "Application queued at Chandpur e-Panchayat Kendra.",
      };
      db.submissions.applications.unshift(record);
      saveDb(db);
      return { application: record };
    }

    if (method === "GET" && pathname === "/api/grievances") return { grievances: db.submissions.grievances };

    if (method === "POST" && pathname === "/api/grievances") {
      if (!body.citizenName || !body.phone || !body.category || !body.description) throw new Error("All grievance fields are required");
      const grievance = {
        refId: makeRef("JNS"),
        citizenName: String(body.citizenName).trim(),
        phone: String(body.phone).trim(),
        ward: String(body.ward || "Chandpur").trim(),
        category: String(body.category).trim(),
        description: String(body.description).trim(),
        status: "Registered - Forwarded to Panchayat Secretary",
        sla: "7 Working Days",
        submittedAt: new Date().toISOString(),
      };
      db.submissions.grievances.unshift(grievance);
      saveDb(db);
      return { grievance };
    }

    if (method === "POST" && pathname === "/api/appointments") {
      if (!body.patientName || !body.phone) throw new Error("patientName and phone are required");
      const appointment = {
        refId: makeRef("ESJ"),
        patientName: String(body.patientName).trim(),
        age: Number(body.age) || null,
        phone: String(body.phone).trim(),
        specialty: String(body.specialty || "General Physician (MBBS)").trim(),
        preferredSlot: String(body.preferredSlot || "10:00 AM - 11:00 AM").trim(),
        symptoms: String(body.symptoms || "").trim(),
        status: "Slot Confirmed",
        submittedAt: new Date().toISOString(),
      };
      db.submissions.appointments.unshift(appointment);
      saveDb(db);
      return { appointment };
    }

    const enrollMatch = pathname.match(/^\/api\/courses\/([^/]+)\/enroll$/);
    if (method === "POST" && enrollMatch) {
      const id = decodeURIComponent(enrollMatch[1]);
      const course = db.courses.find((c) => c.id === id);
      if (!course) throw new Error("Course not found");
      course.enrolledCount += 1;
      saveDb(db);
      return { course };
    }

    if (method === "POST" && pathname === "/api/quiz/submit") {
      const course = db.courses.find((c) => c.id === body.courseId);
      if (!course) throw new Error("Course not found");
      const answers = Array.isArray(body.answers) ? body.answers : [];
      const total = course.quiz.length;
      const correct = course.quiz.reduce((acc, q, idx) => (Number(answers[idx]) === q.answer ? acc + 1 : acc), 0);
      const passed = total > 0 && correct === total;
      let certificate = null;
      if (passed && body.learnerName) {
        certificate = {
          certId: makeRef("CERT"),
          learnerName: String(body.learnerName).trim(),
          courseId: course.id,
          courseTitle: course.title,
          score: correct + "/" + total,
          issuedAt: new Date().toISOString(),
        };
        db.submissions.certificates.unshift(certificate);
        saveDb(db);
      }
      return { correct, total, passed, certificate };
    }

    if (method === "GET" && pathname === "/api/employment") {
      const jobCard = (parsed.searchParams.get("jobCard") || "").trim().toLowerCase();
      const workerName = (parsed.searchParams.get("workerName") || "").trim().toLowerCase();
      const mgnregaRecords = db.employment.mgnregaRecords.filter((r) => {
        const mId = !jobCard || r.jobCardId.toLowerCase().includes(jobCard);
        const mName = !workerName || r.workerName.toLowerCase().includes(workerName);
        return mId && mName;
      });
      return { jobs: db.employment.jobs, mgnregaRecords, shgProducts: db.employment.shgProducts };
    }

    if (method === "POST" && pathname === "/api/shg-orders") {
      const product = db.employment.shgProducts.find((p) => p.id === body.productId);
      if (!product) throw new Error("Product not found");
      const qty = Math.max(1, Number(body.quantity) || 1);
      if (product.stock < qty) throw new Error("Only " + product.stock + " left in stock");
      product.stock -= qty;
      const order = {
        refId: makeRef("SHG"),
        productId: product.id,
        productName: product.name,
        shgGroup: product.shgGroup,
        quantity: qty,
        totalAmount: product.price * qty,
        buyerName: String(body.buyerName).trim(),
        phone: String(body.phone).trim(),
        deliveryMode: body.deliveryMode || "Pickup at Panchayat Haat",
        status: "Confirmed",
        submittedAt: new Date().toISOString(),
      };
      db.submissions.shgOrders.unshift(order);
      saveDb(db);
      return { order, remainingStock: product.stock };
    }

    if (method === "GET" && pathname === "/api/location") {
      return { defaultLocation: db.villageBoard.defaultLocation || null };
    }

    if (method === "POST" && pathname === "/api/location") {
      if (body && body.clear) {
        delete db.villageBoard.defaultLocation;
        saveDb(db);
        return { defaultLocation: null };
      }
      const locality = String(body.locality || "").trim();
      const stateName = String(body.state || "").trim();
      const lat = body.lat !== undefined && body.lat !== null && body.lat !== "" ? Number(body.lat) : undefined;
      const lon = body.lon !== undefined && body.lon !== null && body.lon !== "" ? Number(body.lon) : undefined;
      if (!locality && !stateName && !(Number.isFinite(lat) && Number.isFinite(lon))) {
        throw new Error("Provide locality/state or valid coordinates");
      }
      const saved = {
        locality: locality || "Current Location",
        district: String(body.district || "").trim(),
        state: stateName,
        country: String(body.country || "India").trim(),
        postcode: String(body.postcode || "").trim(),
        ...(Number.isFinite(lat) && Number.isFinite(lon) ? { lat, lon } : {}),
        source: String(body.source || "Permanent Default Location").trim(),
        isPermanent: true,
        pinnedAt: body.pinnedAt || new Date().toISOString(),
      };
      db.villageBoard.defaultLocation = saved;
      saveDb(db);
      return { defaultLocation: saved };
    }

    if (method === "POST" && pathname === "/api/assistant") {
      return answerAssistant(body.question, db);
    }

    throw new Error("Unsupported local API route: " + pathname);
  }

  global.VillageFriendLocalApi = { handle };
})(window);
