import type { CraftCategory, LanguageCode } from "../types/index.ts";

export interface LanguageOption {
  code: LanguageCode;
  nativeLabel: string;
  englishName: string;
  locale: string;
  regionHint: string;
}

export const LANGUAGES: LanguageOption[] = [
  { code: "en", nativeLabel: "English", englishName: "English", locale: "en-IN", regionHint: "Buyer & B2B default" },
  { code: "hi", nativeLabel: "हिन्दी", englishName: "Hindi", locale: "hi-IN", regionHint: "UP, MP, Rajasthan" },
  { code: "gu", nativeLabel: "ગુજરાતી", englishName: "Gujarati", locale: "gu-IN", regionHint: "Kutch, Bhuj, Surat" },
];

export interface TranslationPack {
  nav: {
    studio: string;
    market: string;
    admin: string;
    blueprint: string;
    newListing: string;
  };
  studio: {
    greeting: string;
    subtitle: string;
    listenWelcome: string;
    addProduct: string;
    inventory: string;
    inquiries: string;
    earnings: string;
    tips: string;
    offlineMode: string;
    onlineMode: string;
    syncQueue: string;
    syncNow: string;
    queuedCount: string;
    otpLogin: string;
    inStock: string;
    outOfStock: string;
    markInStock: string;
    markOutStock: string;
    gemExport: string;
    editPrice: string;
    deleteItem: string;
    undo: string;
    accept: string;
    decline: string;
    monthlyEarnings: string;
    ordersDone: string;
    activeItems: string;
    newRequests: string;
    welcomeVoiceText: string;
  };
  wizard: {
    title: string;
    stepPhoto: string;
    stepVoice: string;
    stepPrice: string;
    stepPublish: string;
    openCamera: string;
    capturePhoto: string;
    uploadPhoto: string;
    useSample: string;
    retake: string;
    before: string;
    after: string;
    backdropWhite: string;
    backdropStone: string;
    backdropLinen: string;
    analyzePhoto: string;
    exportSizes: string;
    next: string;
    back: string;
    recordStart: string;
    recordStop: string;
    recordingNow: string;
    sampleVoice: string;
    transcriptLabel: string;
    generateListing: string;
    titleEnLabel: string;
    titleHiLabel: string;
    rawMaterialCost: string;
    laborHours: string;
    hourlyRate: string;
    packagingCost: string;
    calculatePrice: string;
    suggestedPrice: string;
    fairRange: string;
    acceptSuggested: string;
    yourFinalPrice: string;
    stockQty: string;
    moqQty: string;
    publishNow: string;
    saveOffline: string;
    guidanceHoldSteady: string;
    guidanceMoreLight: string;
    guidanceCenter: string;
    guidanceReady: string;
  };
  categories: Record<CraftCategory, string>;
  sampleVoiceTranscript: string;
}

export const TRANSLATIONS: Record<LanguageCode, TranslationPack> = {
  en: {
    nav: {
      studio: "Artisan Studio",
      market: "Buyer Market",
      admin: "Cluster Admin",
      blueprint: "Blueprint",
      newListing: "New Listing",
    },
    studio: {
      greeting: "Namaste",
      subtitle: "Take a photo, speak in your language, and publish to B2B buyers.",
      listenWelcome: "Listen",
      addProduct: "Add New Craft",
      inventory: "My Products",
      inquiries: "Buyer Inquiries",
      earnings: "Earnings",
      tips: "Quick Tips",
      offlineMode: "Offline Mode",
      onlineMode: "Online",
      syncQueue: "Offline Queue",
      syncNow: "Sync Now",
      queuedCount: "waiting to sync",
      otpLogin: "Phone Login Demo",
      inStock: "In Stock",
      outOfStock: "Sold Out",
      markInStock: "Mark In Stock",
      markOutStock: "Mark Sold Out",
      gemExport: "GeM Export",
      editPrice: "Edit",
      deleteItem: "Remove",
      undo: "Undo",
      accept: "Accept Order",
      decline: "Decline",
      monthlyEarnings: "This Month Earnings",
      ordersDone: "Orders Completed",
      activeItems: "Live Listings",
      newRequests: "Open Inquiries",
      welcomeVoiceText:
        "Welcome to KalaSetu. Tap Add New Craft to take a photo, describe your item by voice, and get a fair price suggestion.",
    },
    wizard: {
      title: "Add New Product",
      stepPhoto: "1. Photo Studio",
      stepVoice: "2. Voice Catalog",
      stepPrice: "3. Fair Price",
      stepPublish: "4. Publish",
      openCamera: "Open Camera",
      capturePhoto: "Take Photo",
      uploadPhoto: "Choose from Phone",
      useSample: "Try Sample Craft",
      retake: "Retake",
      before: "Original",
      after: "Studio Enhanced",
      backdropWhite: "Pure White",
      backdropStone: "Soft Stone",
      backdropLinen: "Warm Linen",
      analyzePhoto: "Check Photo Quality",
      exportSizes: "Download Sizes",
      next: "Continue",
      back: "Back",
      recordStart: "Hold or Tap to Speak",
      recordStop: "Stop Recording",
      recordingNow: "Listening...",
      sampleVoice: "Load Sample Voice Note",
      transcriptLabel: "Confirm what you spoke (edit if needed)",
      generateListing: "Create English & Hindi Listing",
      titleEnLabel: "Buyer Title (English)",
      titleHiLabel: "Title (Hindi)",
      rawMaterialCost: "Raw material cost",
      laborHours: "Hours spent making",
      hourlyRate: "Value per hour",
      packagingCost: "Box & packing cost",
      calculatePrice: "Suggest Fair Price",
      suggestedPrice: "Suggested Fair Price",
      fairRange: "Typical Range",
      acceptSuggested: "Use Suggested Price",
      yourFinalPrice: "Your Final Price (You Decide)",
      stockQty: "Pieces available",
      moqQty: "Minimum bulk order",
      publishNow: "Publish to Buyer Market",
      saveOffline: "Save Offline for Later",
      guidanceHoldSteady: "Hold steady",
      guidanceMoreLight: "Move closer to daylight",
      guidanceCenter: "Center the craft inside the box",
      guidanceReady: "Lighting looks good",
    },
    categories: {
      textile: "Textiles & Handloom",
      pottery: "Pottery & Ceramics",
      metalwork: "Metalwork & Brass",
      wood: "Wood Carving",
      jewelry: "Craft Jewelry",
    },
    sampleVoiceTranscript:
      "This is a handwoven indigo cotton and silk stole with natural zari border made over 18 hours in Varanasi, soft finish and ready for gifting.",
  },
  hi: {
    nav: {
      studio: "कारीगर स्टूडियो",
      market: "खरीदार बाज़ार",
      admin: "क्लस्टर एडमिन",
      blueprint: "ब्लूप्रिंट",
      newListing: "नया उत्पाद",
    },
    studio: {
      greeting: "नमस्ते",
      subtitle: "फोटो लें, अपनी भाषा में बोलें और सीधे थोक खरीदारों को बेचें।",
      listenWelcome: "सुनें",
      addProduct: "नया उत्पाद जोड़ें",
      inventory: "मेरा सामान",
      inquiries: "खरीदारों के संदेश",
      earnings: "कमाई",
      tips: "आसान टिप्स",
      offlineMode: "ऑफलाइन मोड",
      onlineMode: "ऑनलाइन",
      syncQueue: "ऑफलाइन कतार",
      syncNow: "अभी भेजें",
      queuedCount: "सिंक के लिए बाकी",
      otpLogin: "फोन लॉगिन डेमो",
      inStock: "उपलब्ध",
      outOfStock: "स्टॉक खत्म",
      markInStock: "उपलब्ध करें",
      markOutStock: "स्टॉक खत्म करें",
      gemExport: "GeM फॉर्मेट",
      editPrice: "बदलें",
      deleteItem: "हटाएं",
      undo: "वापस लें",
      accept: "ऑर्डर स्वीकार करें",
      decline: "अस्वीकार करें",
      monthlyEarnings: "इस महीने की कमाई",
      ordersDone: "पूरे ऑर्डर",
      activeItems: "चालू उत्पाद",
      newRequests: "नए संदेश",
      welcomeVoiceText:
        "कलासेतु में आपका स्वागत है। नया उत्पाद जोड़ें पर दबाएं, फोटो लें और अपनी आवाज में बताएं।",
    },
    wizard: {
      title: "नया उत्पाद जोड़ें",
      stepPhoto: "1. फोटो स्टूडियो",
      stepVoice: "2. आवाज से विवरण",
      stepPrice: "3. सही कीमत",
      stepPublish: "4. प्रकाशित करें",
      openCamera: "कैमरा खोलें",
      capturePhoto: "फोटो खींचें",
      uploadPhoto: "फोन से फोटो चुनें",
      useSample: "नमूना फोटो लें",
      retake: "दोबारा लें",
      before: "पहली फोटो",
      after: "साफ स्टूडियो फोटो",
      backdropWhite: "सफेद बैकग्राउंड",
      backdropStone: "हल्का स्टोन",
      backdropLinen: "कपड़ा टोन",
      analyzePhoto: "फोटो की जांच करें",
      exportSizes: "साइज डाउनलोड",
      next: "आगे बढ़ें",
      back: "पीछे",
      recordStart: "बोलने के लिए दबाएं",
      recordStop: "रिकॉर्डिंग रोकें",
      recordingNow: "सुन रहे हैं...",
      sampleVoice: "नमूना आवाज भरें",
      transcriptLabel: "आपने जो बोला वह जांचें (बदल भी सकते हैं)",
      generateListing: "अंग्रेजी और हिंदी विवरण बनाएं",
      titleEnLabel: "शीर्षक (English)",
      titleHiLabel: "शीर्षक (हिन्दी)",
      rawMaterialCost: "कच्चे माल का खर्च",
      laborHours: "बनाने के घंटे",
      hourlyRate: "प्रति घंटे मेहनत",
      packagingCost: "डिब्बा और पैकिंग खर्च",
      calculatePrice: "उचित कीमत जानें",
      suggestedPrice: "सुझाई गई उचित कीमत",
      fairRange: "सामान्य भाव सीमा",
      acceptSuggested: "यह कीमत चुनें",
      yourFinalPrice: "आपकी अंतिम कीमत (आपका फैसला)",
      stockQty: "कितने पीस हैं",
      moqQty: "न्यूनतम थोक ऑर्डर",
      publishNow: "बाज़ार में प्रकाशित करें",
      saveOffline: "अभी ऑफलाइन सेव करें",
      guidanceHoldSteady: "फोन स्थिर रखें",
      guidanceMoreLight: "रोशनी में जाएं",
      guidanceCenter: "सामान को बीच में रखें",
      guidanceReady: "रोशनी अच्छी है",
    },
    categories: {
      textile: "कपड़ा और हैंडलूम",
      pottery: "मिट्टी और पॉटरी",
      metalwork: "पीतल और धातु",
      wood: "लकड़ी नक्काशी",
      jewelry: "हस्तनिर्मित गहने",
    },
    sampleVoiceTranscript:
      "यह जयपुर की हाथ से बनी नीले फूलों वाली ब्लू पॉटरी फूलदान है, ऊंचाई दस इंच है। इसमें प्राकृतिक कोबाल्ट रंग लगा है और बनाने में नौ घंटे लगे हैं।",
  },
  gu: {
    nav: {
      studio: "કારીગર સ્ટુડિયો",
      market: "ખરીદદાર બજાર",
      admin: "ક્લસ્ટર એડમિન",
      blueprint: "બ્લુપ્રિન્ટ",
      newListing: "નવી વસ્તુ",
    },
    studio: {
      greeting: "નમસ્તે",
      subtitle: "ફોટો લો, તમારી ભાષામાં બોલો અને સીધા જથ્થાબંધ ખરીદદારોને વેચો.",
      listenWelcome: "સાંભળો",
      addProduct: "નવી વસ્તુ ઉમેરો",
      inventory: "મારો માલ",
      inquiries: "ખરીદદારોના સંદેશા",
      earnings: "કમાણી",
      tips: "સરળ ટિપ્સ",
      offlineMode: "ઓફલાઇન મોડ",
      onlineMode: "ઓનલાઇન",
      syncQueue: "ઓફલાઇન કતાર",
      syncNow: "હવે મોકલો",
      queuedCount: "મોકલવાનું બાકી",
      otpLogin: "ફોન લોગિન ડેમો",
      inStock: "ઉપલબ્ધ",
      outOfStock: "સ્ટોક પૂરો",
      markInStock: "ઉપલબ્ધ કરો",
      markOutStock: "પૂરું બતાવો",
      gemExport: "GeM ફોર્મેટ",
      editPrice: "બદલો",
      deleteItem: "દૂર કરો",
      undo: "પાછું લાવો",
      accept: "ઓર્ડર સ્વીકારો",
      decline: "ના પાડો",
      monthlyEarnings: "આ મહિનાની કમાણી",
      ordersDone: "પૂર્ણ ઓર્ડર",
      activeItems: "ચાલુ વસ્તુઓ",
      newRequests: "નવી પૂછપરછ",
      welcomeVoiceText:
        "કલાસેતુમાં આપનું સ્વાગત છે. નવી વસ્તુ ઉમેરો દબાવીને ફોટો લો અને અવાજથી માહિતી આપો.",
    },
    wizard: {
      title: "નવી વસ્તુ ઉમેરો",
      stepPhoto: "1. ફોટો સ્ટુડિયો",
      stepVoice: "2. અવાજથી વિગત",
      stepPrice: "3. યોગ્ય ભાવ",
      stepPublish: "4. પ્રકાશિત કરો",
      openCamera: "કેમેરા ખોલો",
      capturePhoto: "ફોટો પાડો",
      uploadPhoto: "ફોનમાંથી ફોટો લો",
      useSample: "નમૂના ફોટો લો",
      retake: "ફરીથી લો",
      before: "મૂળ ફોટો",
      after: "સાફ સ્ટુડિયો ફોટો",
      backdropWhite: "સફેદ બેકગ્રાઉન્ડ",
      backdropStone: "હળવો સ્ટોન",
      backdropLinen: "કાપડ ટોન",
      analyzePhoto: "ફોટો તપાસો",
      exportSizes: "સાઇઝ ડાઉનલોડ",
      next: "આગળ વધો",
      back: "પાછળ",
      recordStart: "બોલવા માટે દબાવો",
      recordStop: "રેકોર્ડિંગ બંધ કરો",
      recordingNow: "સાંભળી રહ્યું છે...",
      sampleVoice: "નમૂના અવાજ લો",
      transcriptLabel: "તમે જે બોલ્યા તે તપાસો",
      generateListing: "અંગ્રેજી અને હિન્દી વિગત બનાવો",
      titleEnLabel: "શીર્ષક (English)",
      titleHiLabel: "શીર્ષક (हिन्दी)",
      rawMaterialCost: "કાચા માલનો ખર્ચ",
      laborHours: "બનાવવાના કલાકો",
      hourlyRate: "પ્રતિ કલાક મહેનત",
      packagingCost: "પેકિંગ ખર્ચ",
      calculatePrice: "યોગ્ય ભાવ જાણો",
      suggestedPrice: "સૂચવેલો યોગ્ય ભાવ",
      fairRange: "સામાન્ય ભાવ રેન્જ",
      acceptSuggested: "આ ભાવ પસંદ કરો",
      yourFinalPrice: "તમારો અંતિમ ભાવ",
      stockQty: "ઉપલબ્ધ નંગ",
      moqQty: "ઓછામાં ઓછો ઓર્ડર",
      publishNow: "બજારમાં મૂકો",
      saveOffline: "ઓફલાઇન સેવ કરો",
      guidanceHoldSteady: "ફોન સ્થિર રાખો",
      guidanceMoreLight: "વધુ પ્રકાશમાં જાઓ",
      guidanceCenter: "વસ્તુ વચ્ચે રાખો",
      guidanceReady: "પ્રકાશ સરસ છે",
    },
    categories: {
      textile: "કાપડ અને હેન્ડલૂમ",
      pottery: "માટીકામ અને પોટરી",
      metalwork: "પિત્તળ અને ધાતુ",
      wood: "લાકડાનું કામ",
      jewelry: "હસ્તકલા ઘરેણાં",
    },
    sampleVoiceTranscript:
      "આ કચ્છની હાથભરત કરેલી ઊની શાલ છે. તેના પર નાના કાચ અને ભૌમિતિક ડિઝાઇન છે અને તેને બનાવવામાં 28 કલાક લાગ્યા છે.",
  },
};
