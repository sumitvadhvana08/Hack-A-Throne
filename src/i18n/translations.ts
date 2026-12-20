import type { CraftCategory, LanguageCode } from "../types/index.ts";

export interface LanguageOption {
  code: LanguageCode;
  nativeLabel: string;
  englishName: string;
  locale: string;
  regionHint: string;
}

export const LANGUAGES: LanguageOption[] = [
  { code: "hi", nativeLabel: "हिन्दी", englishName: "Hindi", locale: "hi-IN", regionHint: "UP, MP, Rajasthan" },
  { code: "en", nativeLabel: "English", englishName: "English", locale: "en-IN", regionHint: "Buyer & B2B default" },
  { code: "gu", nativeLabel: "ગુજરાતી", englishName: "Gujarati", locale: "gu-IN", regionHint: "Kutch, Bhuj, Surat" },
  { code: "mr", nativeLabel: "मराठी", englishName: "Marathi", locale: "mr-IN", regionHint: "Paithani, Warli" },
  { code: "bn", nativeLabel: "বাংলা", englishName: "Bengali", locale: "bn-IN", regionHint: "Bankura, Shantiniketan" },
  { code: "ta", nativeLabel: "தமிழ்", englishName: "Tamil", locale: "ta-IN", regionHint: "Kanchipuram, Tanjore" },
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
  mr: {
    nav: {
      studio: "कारागीर स्टुडिओ",
      market: "खरेदीदार बाजार",
      admin: "क्लस्टर एडमिन",
      blueprint: "ब्लूप्रिंट",
      newListing: "नवीन वस्तू",
    },
    studio: {
      greeting: "नमस्कार",
      subtitle: "फोटो घ्या, आपल्या भाषेत बोला आणि थेट घाऊक खरेदीदारांना विका.",
      listenWelcome: "ऐका",
      addProduct: "नवीन वस्तू जोडा",
      inventory: "माझ्या वस्तू",
      inquiries: "खरेदीदारांचे संदेश",
      earnings: "कमाई",
      tips: "सोप्या टिप्स",
      offlineMode: "ऑफलाइन मोड",
      onlineMode: "ऑनलाइन",
      syncQueue: "ऑफलाइन रांग",
      syncNow: "आत्ता पाठवा",
      queuedCount: "पाठवायचे बाकी",
      otpLogin: "फोन लॉगिन डेमो",
      inStock: "उपलब्ध",
      outOfStock: "संपले",
      markInStock: "उपलब्ध करा",
      markOutStock: "संपल्याचे दाखवा",
      gemExport: "GeM फॉरमॅट",
      editPrice: "बदला",
      deleteItem: "काढा",
      undo: "मागे घ्या",
      accept: "ऑर्डर स्वीकारा",
      decline: "नाकारा",
      monthlyEarnings: "या महिन्याची कमाई",
      ordersDone: "पूर्ण ऑर्डर",
      activeItems: "सुरू वस्तू",
      newRequests: "नवीन चौकशी",
      welcomeVoiceText:
        "कलासेतू मध्ये आपले स्वागत आहे. फोटो घ्या आणि आवाजात माहिती सांगा.",
    },
    wizard: {
      title: "नवीन वस्तू जोडा",
      stepPhoto: "1. फोटो स्टुडिओ",
      stepVoice: "2. आवाजात माहिती",
      stepPrice: "3. योग्य किंमत",
      stepPublish: "4. प्रसिद्ध करा",
      openCamera: "कॅमेरा उघडा",
      capturePhoto: "फोटो काढा",
      uploadPhoto: "फोनमधून निवडा",
      useSample: "नमुना फोटो घ्या",
      retake: "पुन्हा घ्या",
      before: "मूळ फोटो",
      after: "स्टुडिओ फोटो",
      backdropWhite: "पांढरे बॅकग्राउंड",
      backdropStone: "फिकट स्टोन",
      backdropLinen: "कापड टोन",
      analyzePhoto: "फोटो तपासा",
      exportSizes: "आकार डाउनलोड",
      next: "पुढे जा",
      back: "मागे",
      recordStart: "बोलण्यासाठी दाबा",
      recordStop: "रेकॉर्डिंग थांबवा",
      recordingNow: "ऐकत आहोत...",
      sampleVoice: "नमुना आवाज भरा",
      transcriptLabel: "तुम्ही काय बोललात ते तपासा",
      generateListing: "इंग्रजी आणि हिंदी माहिती बनवा",
      titleEnLabel: "शीर्षक (English)",
      titleHiLabel: "शीर्षक (हिन्दी)",
      rawMaterialCost: "कच्च्या मालाचा खर्च",
      laborHours: "बनवायचे तास",
      hourlyRate: "प्रति तास मजुरी",
      packagingCost: "पॅकिंग खर्च",
      calculatePrice: "योग्य किंमत काढा",
      suggestedPrice: "सुचवलेली किंमत",
      fairRange: "साधारण किंमत श्रेणी",
      acceptSuggested: "ही किंमत ठेवा",
      yourFinalPrice: "तुमची अंतिम किंमत",
      stockQty: "उपलब्ध नग",
      moqQty: "किमान घाऊक ऑर्डर",
      publishNow: "बाजारात प्रसिद्ध करा",
      saveOffline: "ऑफलाइन जतन करा",
      guidanceHoldSteady: "फोन स्थिर ठेवा",
      guidanceMoreLight: "उजेडात या",
      guidanceCenter: "वस्तू मध्यभागी ठेवा",
      guidanceReady: "उजेड चांगला आहे",
    },
    categories: {
      textile: "कापड व हातमाग",
      pottery: "मातीकाम व पॉटरी",
      metalwork: "पितळ व धातू",
      wood: "लाकडी कोरीवकाम",
      jewelry: "हस्तनिर्मित दागिने",
    },
    sampleVoiceTranscript:
      "ही हाताने कोरीवकाम केलेली शीशम लाकडाची जालीदार हत्तीची मूर्ती आहे. नैसर्गिक पॉलिश असून बनवायला बारा तास लागले.",
  },
  bn: {
    nav: {
      studio: "কারিগর স্টুডিও",
      market: "ক্রেতা বাজার",
      admin: "ক্লাস্টার অ্যাডমিন",
      blueprint: "ব্লুপ্রিন্ট",
      newListing: "নতুন পণ্য",
    },
    studio: {
      greeting: "নমস্কার",
      subtitle: "ছবি তুলুন, নিজের ভাষায় বলুন এবং সরাসরি পাইকারি ক্রেতার কাছে বিক্রি করুন।",
      listenWelcome: "শুনুন",
      addProduct: "নতুন পণ্য যোগ করুন",
      inventory: "আমার পণ্য",
      inquiries: "ক্রেতার বার্তা",
      earnings: "আয়",
      tips: "সহজ টিপস",
      offlineMode: "অফলাইন মোড",
      onlineMode: "অনলাইন",
      syncQueue: "অফলাইন তালিকা",
      syncNow: "এখনই পাঠান",
      queuedCount: "পাঠানো বাকি",
      otpLogin: "ফোন লগইন ডেমো",
      inStock: "আছে",
      outOfStock: "শেষ",
      markInStock: "স্টকে আনুন",
      markOutStock: "শেষ দেখান",
      gemExport: "GeM ফরম্যাট",
      editPrice: "বদলান",
      deleteItem: "সরান",
      undo: "ফিরিয়ে আনুন",
      accept: "অর্ডার নিন",
      decline: "বাতিল করুন",
      monthlyEarnings: "এই মাসের আয়",
      ordersDone: "সম্পন্ন অর্ডার",
      activeItems: "চালু পণ্য",
      newRequests: "নতুন জিজ্ঞাসা",
      welcomeVoiceText:
        "কলাসেতুতে স্বাগতম। নতুন পণ্য যোগ করতে বোতামে চাপুন এবং ছবি তুলে কথা বলুন।",
    },
    wizard: {
      title: "নতুন পণ্য যোগ করুন",
      stepPhoto: "1. ফটো স্টুডিও",
      stepVoice: "2. মুখে বর্ণনা",
      stepPrice: "3. ন্যায্য দাম",
      stepPublish: "4. প্রকাশ করুন",
      openCamera: "ক্যামেরা খুলুন",
      capturePhoto: "ছবি তুলুন",
      uploadPhoto: "ফোন থেকে বাছুন",
      useSample: "নমুনা ছবি নিন",
      retake: "আবার তুলুন",
      before: "আসল ছবি",
      after: "স্টুডিও ছবি",
      backdropWhite: "সাদা পটভূমি",
      backdropStone: "হালকা স্টোন",
      backdropLinen: "কাপড়ের টোন",
      analyzePhoto: "ছবি যাচাই করুন",
      exportSizes: "সাইজ ডাউনলোড",
      next: "এগিয়ে যান",
      back: "পেছনে",
      recordStart: "বলতে চাপুন",
      recordStop: "রেকর্ডিং থামান",
      recordingNow: "শুনছি...",
      sampleVoice: "নমুনা কথা নিন",
      transcriptLabel: "আপনার বলা কথা যাচাই করুন",
      generateListing: "ইংরেজি ও হিন্দি বিবরণ তৈরি করুন",
      titleEnLabel: "শিরোনাম (English)",
      titleHiLabel: "শিরোনাম (हिन्दी)",
      rawMaterialCost: "কাঁচামালের খরচ",
      laborHours: "তৈরির সময় (ঘণ্টা)",
      hourlyRate: "প্রতি ঘণ্টার মজুরি",
      packagingCost: "প্যাকিং খরচ",
      calculatePrice: "ন্যায্য দাম দেখুন",
      suggestedPrice: "প্রস্তাবিত ন্যায্য দাম",
      fairRange: "সাধারণ দামের সীমা",
      acceptSuggested: "এই দাম নিন",
      yourFinalPrice: "আপনার চূড়ান্ত দাম",
      stockQty: "কতগুলি আছে",
      moqQty: "ন্যূনতম পাইকারি অর্ডার",
      publishNow: "বাজারে প্রকাশ করুন",
      saveOffline: "অফলাইনে সেভ করুন",
      guidanceHoldSteady: "ফোন স্থির রাখুন",
      guidanceMoreLight: "আলোতে যান",
      guidanceCenter: "পণ্যটি মাঝখানে রাখুন",
      guidanceReady: "আলো ঠিক আছে",
    },
    categories: {
      textile: "বস্ত্র ও তাঁত",
      pottery: "মাটির কাজ",
      metalwork: "পিতল ও ধাতু",
      wood: "কাঠের কাজ",
      jewelry: "হস্তশিল্প গয়না",
    },
    sampleVoiceTranscript:
      "এটি বাঁকুড়ার ঐতিহ্যবাহী ডোকরা পদ্ধতির পিতলের পাখির মূর্তি। এটি হাতে তৈরি এবং বানাতে ১৪ ঘণ্টা সময় লেগেছে।",
  },
  ta: {
    nav: {
      studio: "கலைஞர் ஸ்டுடியோ",
      market: "வாங்குபவர் சந்தை",
      admin: "கிளஸ்டர் நிர்வாகம்",
      blueprint: "வடிவமைப்பு",
      newListing: "புதிய பொருள்",
    },
    studio: {
      greeting: "வணக்கம்",
      subtitle: "புகைப்படம் எடுத்து, உங்கள் மொழியில் பேசி மொத்த வாங்குபவர்களுக்கு விற்கவும்.",
      listenWelcome: "கேளுங்கள்",
      addProduct: "புதிய பொருள் சேர்",
      inventory: "என் பொருட்கள்",
      inquiries: "வாங்குபவர் செய்திகள்",
      earnings: "வருமானம்",
      tips: "எளிய குறிப்புகள்",
      offlineMode: "ஆஃப்லைன்",
      onlineMode: "ஆன்லைன்",
      syncQueue: "ஆஃப்லைன் பட்டியல்",
      syncNow: "இப்போது அனுப்பு",
      queuedCount: "காத்திருக்கிறது",
      otpLogin: "தொலைபேசி உள்நுழைவு",
      inStock: "கையிருப்பில்",
      outOfStock: "தீர்ந்தது",
      markInStock: "கையிருப்பு காட்டு",
      markOutStock: "தீர்ந்ததாக காட்டு",
      gemExport: "GeM வடிவம்",
      editPrice: "மாற்று",
      deleteItem: "நீக்கு",
      undo: "மீட்டமை",
      accept: "ஆர்டரை ஏற்றுக்கொள்",
      decline: "மறு",
      monthlyEarnings: "இந்த மாத வருமானம்",
      ordersDone: "முடிந்த ஆர்டர்கள்",
      activeItems: "நடப்பு பொருட்கள்",
      newRequests: "புதிய விசாரணைகள்",
      welcomeVoiceText:
        "கலாசேதுவிற்கு வரவேற்கிறோம். புகைப்படம் எடுத்து உங்கள் குரலில் விவரம் கூறுங்கள்.",
    },
    wizard: {
      title: "புதிய பொருள் சேர்",
      stepPhoto: "1. புகைப்படம்",
      stepVoice: "2. குரல் பதிவு",
      stepPrice: "3. சரியான விலை",
      stepPublish: "4. வெளியிடு",
      openCamera: "கேமரா திற",
      capturePhoto: "படம் எடு",
      uploadPhoto: "போனிலிருந்து எடு",
      useSample: "மாதிரி படம்",
      retake: "மீண்டும் எடு",
      before: "முந்தைய படம்",
      after: "ஸ்டுடியோ படம்",
      backdropWhite: "வெள்ளை பின்னணி",
      backdropStone: "மென் கல் நிறம்",
      backdropLinen: "துணி நிறம்",
      analyzePhoto: "படம் சரிபார்",
      exportSizes: "அளவு பதிவிறக்கம்",
      next: "தொடர்",
      back: "பின்",
      recordStart: "பேச அழுத்தவும்",
      recordStop: "நிறுத்து",
      recordingNow: "கேட்கிறது...",
      sampleVoice: "மாதிரி குரல் ஏற்று",
      transcriptLabel: "நீங்கள் பேசியதை சரிபார்க்கவும்",
      generateListing: "ஆங்கிலம் & இந்தி பட்டியல் உருவாக்கு",
      titleEnLabel: "தலைப்பு (English)",
      titleHiLabel: "தலைப்பு (हिन्दी)",
      rawMaterialCost: "மூலப்பொருள் செலவு",
      laborHours: "செய்ய எடுத்த மணிநேரம்",
      hourlyRate: "ஒரு மணிநேர கூலி",
      packagingCost: "பேக்கிங் செலவு",
      calculatePrice: "சரியான விலை பார்",
      suggestedPrice: "பரிந்துரைக்கப்பட்ட விலை",
      fairRange: "வழக்கமான விலை வரம்பு",
      acceptSuggested: "இந்த விலையை எடு",
      yourFinalPrice: "உங்கள் இறுதி விலை",
      stockQty: "கையிருப்பு எண்ணிக்கை",
      moqQty: "குறைந்தபட்ச ஆர்டர்",
      publishNow: "சந்தையில் வெளியிடு",
      saveOffline: "ஆஃப்லைனில் சேமி",
      guidanceHoldSteady: "போனை அசையாமல் பிடிக்கவும்",
      guidanceMoreLight: "வெளிச்சத்திற்கு நகரவும்",
      guidanceCenter: "பொருளை நடுவில் வைக்கவும்",
      guidanceReady: "வெளிச்சம் நன்றாக உள்ளது",
    },
    categories: {
      textile: "நெசவு & துணி",
      pottery: "மண்பாண்டம்",
      metalwork: "பித்தளை & உலோகம்",
      wood: "மரச் செதுக்கல்",
      jewelry: "கைவினை நகை",
    },
    sampleVoiceTranscript:
      "இது கையால் செய்யப்பட்ட டெரகோட்டா மண் மற்றும் பித்தளை மணிகள் கொண்ட கழுத்தணி. இது எடை குறைவானது மற்றும் 6 மணி நேரத்தில் செய்யப்பட்டது.",
  },
};
