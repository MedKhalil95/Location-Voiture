/* i18n.js - Flexible EN / FR / AR live translation, template-literal patterns & RTL switcher */
(function () {
  const STORAGE_KEY = 'app_lang';
  const SUPPORTED = ['en', 'fr', 'ar'];

  const TRANSLATIONS = {
    en: {
      brand: 'CarRental',
      nav_home: 'Home',
      nav_check_rental: 'My Booking',
      nav_admin: 'Admin',
      nav_back_cars: 'Back to Cars',
      nav_dashboard: 'Dashboard',
      nav_rentals: 'Requests',
      nav_cars: 'Cars',
      nav_users: 'Users',
      nav_active: 'Active Rentals',
      nav_logout: 'Log out',
      admin_panel: 'Admin Panel',
      start_date: 'Start Date',
      end_date: 'End Date',
      pickup_location: 'Pickup Location',
      select_pickup: 'Select pickup location',
      search_cars: 'Search Available Cars',
      reset: 'Reset',
      available_cars: 'Available Cars',
      available_selected: 'Available for your dates',
      available_today: 'Available Today',
      booked_today: 'Booked Today',
      rent_now: 'Rent Now',
      total_label: 'Total',
      you_save: 'You save',
      day_word: 'day',
      days_word: 'days',
      pickup_label: 'Pickup',
      discount_applied: 'discount applied',
      discount_rate: 'Discount',
      total_price: 'Final Total',
      col_actions: 'Actions & Tiers',
      discount_help: 'Set custom day thresholds and discount % (e.g. 5d→5%, 10d→10%, 15d→15%). Under the lowest tier = 0%.',
      days_discount_hint: '5% at 5d · 10% at 10d · 15% at 15d',
    },
    fr: {
      brand: 'LocationAuto',
      nav_home: 'Accueil',
      nav_check_rental: 'Ma Réservation',
      nav_admin: 'Admin',
      nav_back_cars: 'Retour aux voitures',
      nav_dashboard: 'Tableau de bord',
      nav_rentals: 'Demandes',
      nav_cars: 'Voitures',
      nav_users: 'Utilisateurs',
      nav_active: 'Locations actives',
      nav_logout: 'Déconnexion',
      admin_panel: 'Espace Admin',
      start_date: 'Date de début',
      end_date: 'Date de fin',
      pickup_location: 'Lieu de prise en charge',
      select_pickup: 'Choisir le lieu de retrait',
      search_cars: 'Rechercher les voitures',
      reset: 'Réinitialiser',
      available_cars: 'Voitures disponibles',
      available_selected: 'Disponible pour vos dates',
      available_today: 'Disponible aujourd’hui',
      booked_today: 'Réservée aujourd’hui',
      rent_now: 'Réserver',
      total_label: 'Total',
      you_save: 'Économie',
      day_word: 'jour',
      days_word: 'jours',
      pickup_label: 'Retrait',
      discount_applied: 'remise appliquée',
      discount_rate: 'Remise',
      total_price: 'Prix final',
      col_actions: 'Actions & Paliers',
      discount_help: 'Définissez vos paliers en jours et remises % (ex : 5j→5%, 10j→10%, 15j→15%). En dessous = 0%.',
      days_discount_hint: '5% dès 5j · 10% dès 10j · 15% dès 15j',
    },
    ar: {
      brand: 'كراء السيارات',
      nav_home: 'الرئيسية',
      nav_check_rental: 'حجزي',
      nav_admin: 'الإدارة',
      nav_back_cars: 'العودة إلى السيارات',
      nav_dashboard: 'لوحة التحكم',
      nav_rentals: 'الطلبات',
      nav_cars: 'السيارات',
      nav_users: 'المستخدمون',
      nav_active: 'الحجوزات النشطة',
      nav_logout: 'تسجيل الخروج',
      admin_panel: 'لوحة الإدارة',
      start_date: 'تاريخ البداية',
      end_date: 'تاريخ النهاية',
      pickup_location: 'مكان التسليم',
      select_pickup: 'اختر مكان التسليم',
      search_cars: 'ابحث عن السيارات المتاحة',
      reset: 'إعادة ضبط',
      available_cars: 'السيارات المتاحة',
      available_selected: 'متاحة في هذه التواريخ',
      available_today: 'متاحة اليوم',
      booked_today: 'محجوزة اليوم',
      rent_now: 'احجز الآن',
      total_label: 'المجموع',
      you_save: 'توفير',
      day_word: 'يوم',
      days_word: 'أيام',
      pickup_label: 'التسليم',
      discount_applied: 'تم تطبيق التخفيض',
      discount_rate: 'نسبة التخفيض',
      total_price: 'السعر النهائي',
      col_actions: 'الإجراءات والشرائح',
      discount_help: 'حدد عدد الأيام ونسبة التخفيض (مثال: 5أ←5%، 10أ←10%، 15أ←15%). أقل من أول شريحة = 0%.',
      days_discount_hint: '5% لـ 5أ · 10% لـ 10أ · 15% لـ 15أ',
    },
  };

  // Exact phrase dictionary for lossless automatic DOM translation across ALL pages
  const PHRASES = {
    // Nav & general
    'CarRental': { fr: 'LocationAuto', ar: 'كراء السيارات' },
    'Home': { fr: 'Accueil', ar: 'الرئيسية' },
    'Back to Cars': { fr: 'Retour aux voitures', ar: 'العودة إلى السيارات' },
    'Dashboard': { fr: 'Tableau de bord', ar: 'لوحة التحكم' },
    'Rentals': { fr: 'Demandes', ar: 'الطلبات' },
    'Rental Requests': { fr: 'Demandes de location', ar: 'طلبات الكراء' },
    'Active': { fr: 'Actives', ar: 'النشطة' },
    'Active Rentals': { fr: 'Locations actives', ar: 'الحجوزات النشطة' },
    'Cars': { fr: 'Voitures', ar: 'السيارات' },
    'Users': { fr: 'Utilisateurs', ar: 'المستخدمون' },
    'Logout': { fr: 'Déconnexion', ar: 'تسجيل الخروج' },
    'Admin Panel': { fr: 'Espace Admin', ar: 'لوحة الإدارة' },
    'Admin Dashboard': { fr: 'Tableau de bord Admin', ar: 'لوحة تحكم الإدارة' },
    'Admin Login': { fr: 'Connexion Admin', ar: 'تسجيل دخول الإدارة' },
    'Login': { fr: 'Connexion', ar: 'دخول' },
    'Check Rental Status': { fr: 'Vérifier ma réservation', ar: 'متابعة حالة حجزك' },
    'Check Status': { fr: 'Vérifier', ar: 'تحقق من الحالة' },

    // Home & Search
    'Select Your Rental Details': { fr: 'Choisissez les détails de location', ar: 'اختر تفاصيل الكراء' },
    'Choose your rental period and pickup location': { fr: 'Sélectionnez votre période et votre lieu de retrait', ar: 'حدد مدة الكراء ومكان الاستلام' },
    'Start Date': { fr: 'Date de début', ar: 'تاريخ البداية' },
    'End Date': { fr: 'Date de fin', ar: 'تاريخ النهاية' },
    'Pickup Location': { fr: 'Lieu de retrait', ar: 'مكان التسليم' },
    'Pickup Location:': { fr: 'Lieu de retrait :', ar: 'مكان التسليم:' },
    'Pickup:': { fr: 'Retrait :', ar: 'التسليم:' },
    'Select pickup location': { fr: 'Choisir le lieu de retrait', ar: 'اختر مكان التسليم' },
    'Where would you like to pick up the car?': { fr: 'Où souhaitez-vous récupérer la voiture ?', ar: 'أين تفضل استلام السيارة؟' },
    'Please select a start date': { fr: 'Choisissez une date de début', ar: 'يرجى اختيار تاريخ البداية' },
    'Please select an end date': { fr: 'Choisissez une date de fin', ar: 'يرجى اختيار تاريخ النهاية' },
    'Search Available Cars': { fr: 'Rechercher les voitures', ar: 'ابحث عن السيارات المتاحة' },
    'Reset': { fr: 'Réinitialiser', ar: 'إعادة ضبط' },
    'Available Cars': { fr: 'Voitures disponibles', ar: 'السيارات المتاحة' },
    'Select from our collection of reliable and comfortable vehicles': { fr: 'Choisissez parmi nos véhicules fiables et confortables', ar: 'اختر من بين سياراتنا الموثوقة والمريحة' },
    'Loading cars...': { fr: 'Chargement des voitures...', ar: 'جارٍ تحميل السيارات...' },
    'Loading available cars...': { fr: 'Chargement des voitures disponibles...', ar: 'جارٍ تحميل السيارات المتاحة...' },
    'No Cars Available': { fr: 'Aucune voiture disponible', ar: 'لا توجد سيارات متاحة' },
    'No cars are available for the selected dates. Please try different dates or check back later.': { fr: 'Aucune voiture n’est libre pour ces dates. Essayez une autre période.', ar: 'لا توجد سيارات شاغرة في هذه التواريخ. جرّب فترة أخرى.' },
    'Try Different Dates': { fr: 'Essayer d’autres dates', ar: 'تجربة تواريخ أخرى' },
    'Rent Now': { fr: 'Réserver', ar: 'احجز الآن' },
    'Check Availability': { fr: 'Voir la disponibilité', ar: 'تحقق من التوفر' },
    'Not Available': { fr: 'Indisponible', ar: 'غير متاحة' },
    'Available for Selected Dates': { fr: 'Disponible pour ces dates', ar: 'متاحة في هذه التواريخ' },
    'Available for your dates': { fr: 'Disponible pour vos dates', ar: 'متاحة في هذه التواريخ' },
    'Available Today': { fr: 'Disponible aujourd’hui', ar: 'متاحة اليوم' },
    'Booked Today': { fr: 'Réservée aujourd’hui', ar: 'محجوزة اليوم' },
    'Booked today': { fr: 'Réservée aujourd’hui', ar: 'محجوزة اليوم' },
    'View Booked Dates': { fr: 'Voir les dates réservées', ar: 'عرض التواريخ المحجوزة' },
    'Main Office - Downtown': { fr: 'Agence principale - Centre-ville', ar: 'المكتب الرئيسي - وسط المدينة' },
    'Airport Branch': { fr: 'Agence Aéroport', ar: 'فرع المطار' },
    'City Center': { fr: 'Centre-ville', ar: 'وسط المدينة' },
    'North Station': { fr: 'Gare du Nord', ar: 'المحطة الشمالية' },
    'Other (please specify in address)': { fr: 'Autre (préciser dans l’adresse)', ar: 'مكان آخر (وضّحه في العنوان)' },

    // Rent Page
    'Complete Your Rental': { fr: 'Finaliser votre réservation', ar: 'إتمام طلب الكراء' },
    'Please enter your information to finalize the rental request': { fr: 'Renseignez vos coordonnées pour finaliser la demande', ar: 'أدخل بياناتك لإتمام طلب الكراء' },
    'Rental Period:': { fr: 'Période :', ar: 'الفترة:' },
    'Duration:': { fr: 'Durée :', ar: 'المدة:' },
    'Discount:': { fr: 'Remise :', ar: 'التخفيض:' },
    'Final Total:': { fr: 'Prix final :', ar: 'السعر النهائي:' },
    'Total Price:': { fr: 'Prix total :', ar: 'السعر الإجمالي:' },
    'Your Information': { fr: 'Vos informations', ar: 'بياناتك الشخصية' },
    'Full Name': { fr: 'Nom complet', ar: 'الاسم الكامل' },
    'Phone Number': { fr: 'Numéro de téléphone', ar: 'رقم الهاتف' },
    'Enter your full name': { fr: 'Entrez votre nom complet', ar: 'أدخل اسمك الكامل' },
    'Enter your phone number (8 digits)': { fr: 'Entrez votre numéro (8 chiffres)', ar: 'أدخل رقم هاتفك (8 أرقام)' },
    'Enter exactly 8 digits (e.g., 12345678)': { fr: 'Entrez 8 chiffres exactement (ex : 12345678)', ar: 'أدخل 8 أرقام بالضبط (مثال: 12345678)' },
    'Address': { fr: 'Adresse', ar: 'العنوان' },
    'Enter your complete address including city and postal code': { fr: 'Entrez votre adresse complète (ville, code postal)', ar: 'أدخل عنوانك الكامل مع المدينة والرمز البريدي' },
    'Submit Rental Request': { fr: 'Envoyer la demande', ar: 'إرسال طلب الكراء' },

    // Admin Cars & Rentals
    'Car Management': { fr: 'Gestion des voitures', ar: 'إدارة السيارات' },
    'Manage your car inventory, prices, and availability': { fr: 'Gérez vos voitures, tarifs, paliers de remise et disponibilités', ar: 'إدارة السيارات والأسعار وشرائح التخفيض وحالة التوفر' },
    'Add New Car': { fr: 'Ajouter une voiture', ar: 'إضافة سيارة جديدة' },
    'Add First Car': { fr: 'Ajouter la première voiture', ar: 'إضافة أول سيارة' },
    'Edit Car': { fr: 'Modifier la voiture', ar: 'تعديل السيارة' },
    'Refresh': { fr: 'Actualiser', ar: 'تحديث' },
    'ID': { fr: 'ID', ar: 'الرقم' },
    'Image': { fr: 'Image', ar: 'الصورة' },
    'Car Name': { fr: 'Voiture', ar: 'السيارة' },
    'Car Name *': { fr: 'Nom de la voiture *', ar: 'اسم السيارة *' },
    'Description': { fr: 'Description', ar: 'الوصف' },
    'Description *': { fr: 'Description *', ar: 'الوصف *' },
    'Price/Day (DT)': { fr: 'Prix/Jour (DT)', ar: 'السعر/اليوم (د.ت)' },
    'Price per Day (DT) *': { fr: 'Prix par jour (DT) *', ar: 'السعر اليومي (د.ت) *' },
    'Status': { fr: 'Statut', ar: 'الحالة' },
    'Bookings': { fr: 'Réservations', ar: 'الحجوزات' },
    'Actions & Tiers': { fr: 'Actions & Paliers', ar: 'الإجراءات والشرائح' },
    'Actions & Rate': { fr: 'Actions & Taux', ar: 'الإجراءات والنسبة' },
    'Available': { fr: 'Disponible', ar: 'متاحة' },
    'Disabled': { fr: 'Désactivée', ar: 'معطّلة' },
    'Unavailable': { fr: 'Indisponible', ar: 'غير متاحة' },
    'No bookings': { fr: 'Aucune réservation', ar: 'لا توجد حجوزات' },
    'Next Available': { fr: 'Prochaine dispo', ar: 'متاحة لاحقاً' },
    'Edit': { fr: 'Modifier', ar: 'تعديل' },
    'Disable': { fr: 'Désactiver', ar: 'تعطيل' },
    'Enable': { fr: 'Activer', ar: 'تفعيل' },
    'Delete': { fr: 'Supprimer', ar: 'حذف' },
    'Cancel': { fr: 'Annuler', ar: 'إلغاء' },
    'Save': { fr: 'Enregistrer', ar: 'حفظ' },
    'Save Car': { fr: 'Enregistrer', ar: 'حفظ السيارة' },
    'Save Price': { fr: 'Enregistrer le prix', ar: 'حفظ السعر' },
    'Final Price (DT):': { fr: 'Prix final (DT) :', ar: 'السعر النهائي (د.ت):' },
    'Admin price': { fr: 'Prix admin', ar: 'سعر الإدارة' },
    'Available for rent': { fr: 'Disponible à la location', ar: 'متاحة للكراء' },
    'Car Image': { fr: 'Photo de la voiture', ar: 'صورة السيارة' },
    'Take Photo': { fr: 'Prendre une photo', ar: 'التقاط صورة' },
    'Gallery': { fr: 'Galerie', ar: 'المعرض' },
    'Browse': { fr: 'Parcourir', ar: 'تصفح' },
    'Remove Image': { fr: 'Supprimer l’image', ar: 'إزالة الصورة' },
    'Enter price in Tunisian Dinar': { fr: 'Entrez le prix en dinar tunisien', ar: 'أدخل السعر بالدينار التونسي' },
    'Discount Tiers (Days → %)': { fr: 'Paliers de remise (Jours → %)', ar: 'شرائح التخفيض (الأيام ← %)' },
    'Add Tier': { fr: 'Ajouter un palier', ar: 'إضافة شريحة' },
    'Approve': { fr: 'Approuver', ar: 'قبول' },
    'Reject': { fr: 'Refuser', ar: 'رفض' },
    'Pending': { fr: 'En attente', ar: 'قيد الانتظار' },
    'Approved': { fr: 'Approuvée', ar: 'مقبولة' },
    'Rejected': { fr: 'Refusée', ar: 'مرفوضة' },
    'Completed': { fr: 'Terminée', ar: 'مكتملة' },
    'Cancelled': { fr: 'Annulée', ar: 'ملغاة' },
    'Welcome back': { fr: 'Bon retour', ar: 'مرحباً بعودتك' },
    'Total Cars': { fr: 'Total voitures', ar: 'إجمالي السيارات' },
    'Available Cars': { fr: 'Voitures disponibles', ar: 'السيارات المتاحة' },
    'Pending Requests': { fr: 'Demandes en attente', ar: 'الطلبات المعلقة' },
    'Approved Rentals': { fr: 'Locations approuvées', ar: 'الحجوزات المقبولة' },
    'Total Revenue': { fr: 'Revenu total', ar: 'الإيرادات الكلية' },
    'Monthly Revenue': { fr: 'Revenu mensuel', ar: 'إيرادات الشهر' },
    'Manage Cars': { fr: 'Gérer les voitures', ar: 'إدارة السيارات' },
    'Manage Users': { fr: 'Gérer les utilisateurs', ar: 'إدارة المستخدمين' },
    'View Rentals': { fr: 'Voir les locations', ar: 'عرض الحجوزات' },
    'User Management': { fr: 'Gestion des utilisateurs', ar: 'إدارة المستخدمين' },
    'Active Rentals Management': { fr: 'Gestion des locations actives', ar: 'إدارة الحجوزات النشطة' },
    'Rental Requests Management': { fr: 'Gestion des demandes', ar: 'إدارة طلبات الكراء' },
  };

  // Flexible pattern translators for dynamic strings (Start: ..., End: ..., Cars available from ..., Pickup: ...)
  const PATTERNS = [
    {
      re: /^Start:\s*(.+)$/i,
      fr: (m) => `Début : ${m[1]}`,
      ar: (m) => `البداية: ${m[1]}`,
    },
    {
      re: /^End:\s*(.+)$/i,
      fr: (m) => `Fin : ${m[1]}`,
      ar: (m) => `النهاية: ${m[1]}`,
    },
    {
      re: /^Cars available from\s+(.+?)\s+to\s+(.+?)\s*•\s*Pickup:\s*(.+)$/i,
      fr: (m) => `Voitures disponibles du ${m[1]} au ${m[2]} • Retrait : ${m[3]}`,
      ar: (m) => `السيارات المتاحة من ${m[1]} إلى ${m[2]} • التسليم: ${m[3]}`,
    },
    {
      re: /^Pickup:\s*(.+)$/i,
      fr: (m) => `Retrait : ${m[1]}`,
      ar: (m) => `التسليم: ${m[1]}`,
    },
    {
      re: /^Total:\s*(.+)$/i,
      fr: (m) => `Total : ${m[1]}`,
      ar: (m) => `المجموع: ${m[1]}`,
    },
  ];

  function translatePattern(text, lang) {
    if (lang === 'en') return null;
    for (const p of PATTERNS) {
      const m = text.match(p.re);
      if (m && typeof p[lang] === 'function') {
        return p[lang](m);
      }
    }
    return null;
  }

  let isApplying = false;

  function getSavedLang() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved && SUPPORTED.includes(saved)) return saved;
    } catch (_) {}
    const m = document.cookie.match(/(?:^|;\s*)app_lang=([a-z]{2})/);
    if (m && SUPPORTED.includes(m[1])) return m[1];
    return 'en';
  }

  function t(key, fallback) {
    const lang = window.CURRENT_LANG || getSavedLang();
    return (TRANSLATIONS[lang] && TRANSLATIONS[lang][key]) || TRANSLATIONS.en[key] || fallback || key;
  }

  function applyDirection(lang) {
    document.documentElement.setAttribute('lang', lang);
    document.documentElement.setAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr');
    document.body.classList.toggle('rtl-active', lang === 'ar');
  }

  function translateTextNodes(root, lang) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    let node;
    while ((node = walker.nextNode())) {
      const parent = node.parentElement;
      if (!parent) continue;
      const tag = parent.tagName;
      if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT' || tag === 'OPTION' || tag === 'SELECT' || parent.classList.contains('lang-btn')) {
        continue;
      }
      const raw = node.nodeValue;
      if (!raw || !raw.trim()) continue;

      if (!node._i18nOrig) {
        const trimmed = raw.trim();
        if (PHRASES[trimmed] || translatePattern(trimmed, 'fr') || translatePattern(trimmed, 'ar')) {
          node._i18nOrig = trimmed;
          node._i18nLead = raw.match(/^\s*/)[0];
          node._i18nTrail = raw.match(/\s*$/)[0];
        } else {
          continue;
        }
      }

      const orig = node._i18nOrig;
      if (lang === 'en') {
        node.nodeValue = `${node._i18nLead}${orig}${node._i18nTrail}`;
      } else if (PHRASES[orig] && PHRASES[orig][lang]) {
        node.nodeValue = `${node._i18nLead}${PHRASES[orig][lang]}${node._i18nTrail}`;
      } else {
        const pat = translatePattern(orig, lang);
        if (pat) node.nodeValue = `${node._i18nLead}${pat}${node._i18nTrail}`;
      }
    }
  }

  function translateAttrs(root, lang) {
    root.querySelectorAll('[placeholder]').forEach((el) => {
      if (!el.dataset.i18nOrigPh) {
        const val = el.getAttribute('placeholder')?.trim();
        if (val && PHRASES[val]) el.dataset.i18nOrigPh = val;
      }
      const orig = el.dataset.i18nOrigPh;
      if (orig) {
        el.setAttribute('placeholder', lang === 'en' ? orig : (PHRASES[orig]?.[lang] || orig));
      }
    });

    root.querySelectorAll('[title]').forEach((el) => {
      if (!el.dataset.i18nOrigTitle) {
        const val = el.getAttribute('title')?.trim();
        if (val && PHRASES[val]) el.dataset.i18nOrigTitle = val;
      }
      const orig = el.dataset.i18nOrigTitle;
      if (orig) {
        el.setAttribute('title', lang === 'en' ? orig : (PHRASES[orig]?.[lang] || orig));
      }
    });
  }

  function translateDOM(lang, root = document.body) {
    if (!root || isApplying) return;
    isApplying = true;
    try {
      root.querySelectorAll('[data-i18n]').forEach((el) => {
        const key = el.getAttribute('data-i18n');
        const val = TRANSLATIONS[lang] && TRANSLATIONS[lang][key];
        if (!val) return;
        const icon = el.querySelector('i');
        if (icon && el.childNodes.length > 1) {
          el.innerHTML = `${icon.outerHTML} ${val}`;
        } else {
          el.textContent = val;
        }
      });
      translateTextNodes(root, lang);
      translateAttrs(root, lang);
    } finally {
      isApplying = false;
    }
  }

  function updateSwitcherUI(lang) {
    document.querySelectorAll('.lang-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-lang') === lang);
    });
  }

  function setLanguage(lang) {
    if (!SUPPORTED.includes(lang)) lang = 'en';
    window.CURRENT_LANG = lang;
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch (_) {}
    document.cookie = `app_lang=${lang}; path=/; max-age=31536000; SameSite=Lax`;
    applyDirection(lang);
    translateDOM(lang);
    updateSwitcherUI(lang);
    document.dispatchEvent(new CustomEvent('app:langchange', { detail: { lang } }));
  }

  function createSwitcherElement() {
    const wrap = document.createElement('div');
    wrap.className = 'lang-switcher';
    wrap.setAttribute('role', 'group');
    wrap.setAttribute('aria-label', 'Language selector');
    wrap.innerHTML = `
      <button type="button" class="lang-btn" data-lang="en">EN</button>
      <button type="button" class="lang-btn" data-lang="fr">FR</button>
      <button type="button" class="lang-btn" data-lang="ar">ع</button>
    `;
    wrap.querySelectorAll('.lang-btn').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        setLanguage(btn.getAttribute('data-lang'));
      });
    });
    return wrap;
  }

  function injectLanguageSwitcher() {
    if (document.querySelector('.lang-switcher')) return;
    const switcher = createSwitcherElement();
    const navContainer =
      document.querySelector('.nav-container') ||
      document.querySelector('.navbar .container') ||
      document.querySelector('nav');

    if (navContainer) {
      const mobileBtn = navContainer.querySelector('.mobile-menu-btn');
      if (mobileBtn) {
        navContainer.insertBefore(switcher, mobileBtn);
      } else {
        navContainer.appendChild(switcher);
      }
    } else {
      switcher.classList.add('lang-switcher-floating');
      document.body.appendChild(switcher);
    }
  }

  function observeDynamicContent() {
    const observer = new MutationObserver((mutations) => {
      if (isApplying || !window.CURRENT_LANG || window.CURRENT_LANG === 'en') return;
      for (const m of mutations) {
        if (m.addedNodes && m.addedNodes.length > 0) {
          translateDOM(window.CURRENT_LANG, document.body);
          break;
        }
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }

  window.i18n = { t, setLanguage, getLang: getSavedLang, translateDOM, TRANSLATIONS, PHRASES, PATTERNS };
  window.CURRENT_LANG = getSavedLang();

  document.addEventListener('DOMContentLoaded', () => {
    injectLanguageSwitcher();
    setLanguage(window.CURRENT_LANG);
    observeDynamicContent();
  });
})();
