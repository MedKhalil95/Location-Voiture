/* i18n.js - Lightweight EN / FR / AR translation & RTL switcher */
(function () {
  const STORAGE_KEY = 'app_lang';
  const SUPPORTED = ['en', 'fr', 'ar'];

  const TRANSLATIONS = {
    en: {
      // Brand & Nav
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

      // Hero & Search (index.html)
      hero_title: 'Find the right car for your trip',
      hero_subtitle: 'Simple booking, clear prices, and 5% off when you rent for 5 days or more.',
      start_date: 'Start Date',
      end_date: 'End Date',
      pickup_location: 'Pickup Location',
      select_pickup: 'Select pickup location',
      pickup_help: 'Where would you like to pick up the car?',
      search_cars: 'Search Available Cars',
      reset: 'Reset',
      available_cars: 'Available Cars',
      select_vehicle_sub: 'Pick from our well-maintained vehicles ready for the road.',
      no_cars_title: 'No Cars Available',
      no_cars_desc: 'No cars are free for those dates. Try adjusting your dates or check back soon.',
      try_diff_dates: 'Try Different Dates',
      loading_cars: 'Loading available cars...',
      select_start_prompt: 'Please select a start date',
      select_end_prompt: 'Please select an end date',
      rental_period: 'Rental Period',
      days_discount_hint: '5% off for 5+ days',
      discount_applied: '5% discount applied',
      no_discount_badge: '0% discount',
      available_selected: 'Available for your dates',
      available_today: 'Available Today',
      booked_today: 'Booked Today',
      disabled_by_admin: 'Unavailable',
      rent_now: 'Rent Now',
      check_availability: 'Check Dates',
      not_available: 'Not Available',
      total_label: 'Total',
      original_label: 'Was',
      you_save: 'You save',
      per_day: '/day',
      days_word: 'days',
      day_word: 'day',
      pickup_label: 'Pickup',
      booked_dates: 'Booked Dates',
      view_booked_dates: 'View Booked Dates',
      loc_main: 'Main Office - Downtown',
      loc_airport: 'Airport Branch',
      loc_city: 'City Center',
      loc_north: 'North Station',
      loc_other: 'Other (specify in address)',

      // Rent page
      complete_rental: 'Complete Your Rental',
      complete_rental_sub: 'Fill in your details below and we will confirm your booking shortly.',
      your_info: 'Your Details',
      full_name: 'Full Name',
      phone_number: 'Phone Number',
      phone_hint: 'Enter 8 digits (e.g., 12345678)',
      address: 'Address',
      submit_request: 'Send Rental Request',
      processing: 'Sending...',
      duration: 'Duration',
      discount_rate: 'Discount',
      total_price: 'Final Total',
      regular_price: 'Standard Price',

      // Check rental page
      check_booking_title: 'Check Your Booking',
      check_booking_sub: 'Enter the phone number you used to book and see your rental status.',
      check_status_btn: 'Check Status',

      // Login
      admin_login: 'Admin Sign In',
      email: 'Email',
      password: 'Password',
      sign_in: 'Sign In',

      // Admin Dashboard
      dashboard_title: 'Admin Dashboard',
      dashboard_sub: 'Manage your fleet, bookings, pricing, and customers in one place.',
      manage_cars: 'Manage Cars',
      manage_cars_desc: 'Add or edit cars, adjust daily prices and 5+ day discount rates, or disable vehicles.',
      manage_requests: 'Rental Requests',
      manage_requests_desc: 'Review new bookings, choose final prices, and approve or reject requests.',
      manage_users: 'Users',
      manage_users_desc: 'View and manage user and admin accounts.',
      active_rentals_title: 'Active Rentals',
      active_rentals_desc: 'Track ongoing and upcoming approved rentals.',

      // Admin Cars
      car_management: 'Car Management',
      car_management_sub: 'Update prices, discount rates (5+ days), and car availability.',
      add_new_car: 'Add New Car',
      refresh: 'Refresh',
      col_id: 'ID',
      col_image: 'Image',
      col_car_name: 'Car',
      col_description: 'Description',
      col_price: 'Price/Day (DT)',
      col_status: 'Status',
      col_bookings: 'Bookings',
      col_actions: 'Actions & Rate',
      enabled: 'Available',
      disabled: 'Disabled',
      edit: 'Edit',
      disable: 'Disable',
      enable: 'Enable',
      delete: 'Delete',
      save_car: 'Save Car',
      cancel: 'Cancel',
      rate_label: '5+d rate',
      discount_help: 'Applied automatically on rentals of 5 days or more (0% for under 5 days).',
      preview_5d: '5-day example',
      no_bookings: 'No bookings',
      booked_count: 'booked',
      final_price: 'Final Price (DT)',
      save_price: 'Save Price',
      custom_price: 'Custom price set by admin',
      price_updated: 'Price updated!',
      car_disabled_msg: 'Car disabled and hidden from available listings.',
      car_enabled_msg: 'Car enabled and visible to customers.',
    },

    fr: {
      // Brand & Nav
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

      // Hero & Search
      hero_title: 'Trouvez la voiture idéale pour votre trajet',
      hero_subtitle: 'Réservation simple, tarifs clairs et -5% dès 5 jours de location.',
      start_date: 'Date de début',
      end_date: 'Date de fin',
      pickup_location: 'Lieu de prise en charge',
      select_pickup: 'Choisir le lieu de retrait',
      pickup_help: 'Où souhaitez-vous récupérer la voiture ?',
      search_cars: 'Rechercher les voitures',
      reset: 'Réinitialiser',
      available_cars: 'Voitures disponibles',
      select_vehicle_sub: 'Choisissez parmi nos véhicules fiables et bien entretenus.',
      no_cars_title: 'Aucune voiture disponible',
      no_cars_desc: 'Aucune voiture n’est libre pour ces dates. Essayez une autre période.',
      try_diff_dates: 'Essayer d’autres dates',
      loading_cars: 'Chargement des voitures...',
      select_start_prompt: 'Choisissez une date de début',
      select_end_prompt: 'Choisissez une date de fin',
      rental_period: 'Durée',
      days_discount_hint: '-5% dès 5 jours',
      discount_applied: 'Remise de 5% appliquée',
      no_discount_badge: '0% remise',
      available_selected: 'Disponible pour vos dates',
      available_today: 'Disponible aujourd’hui',
      booked_today: 'Réservée aujourd’hui',
      disabled_by_admin: 'Indisponible',
      rent_now: 'Réserver',
      check_availability: 'Voir les dates',
      not_available: 'Indisponible',
      total_label: 'Total',
      original_label: 'Avant',
      you_save: 'Économie',
      per_day: '/jour',
      days_word: 'jours',
      day_word: 'jour',
      pickup_label: 'Retrait',
      booked_dates: 'Dates réservées',
      view_booked_dates: 'Voir les dates réservées',
      loc_main: 'Agence principale - Centre-ville',
      loc_airport: 'Agence Aéroport',
      loc_city: 'Centre-ville',
      loc_north: 'Gare du Nord',
      loc_other: 'Autre (préciser dans l’adresse)',

      // Rent page
      complete_rental: 'Finaliser votre réservation',
      complete_rental_sub: 'Renseignez vos coordonnées, nous vous contacterons rapidement pour confirmer.',
      your_info: 'Vos informations',
      full_name: 'Nom complet',
      phone_number: 'Téléphone',
      phone_hint: '8 chiffres exactement (ex : 12345678)',
      address: 'Adresse',
      submit_request: 'Envoyer la demande',
      processing: 'Envoi...',
      duration: 'Durée',
      discount_rate: 'Remise',
      total_price: 'Prix final',
      regular_price: 'Prix normal',

      // Check rental page
      check_booking_title: 'Suivre ma réservation',
      check_booking_sub: 'Entrez votre numéro de téléphone pour consulter l’état de votre demande.',
      check_status_btn: 'Vérifier',

      // Login
      admin_login: 'Connexion Admin',
      email: 'E-mail',
      password: 'Mot de passe',
      sign_in: 'Se connecter',

      // Admin Dashboard
      dashboard_title: 'Tableau de bord Admin',
      dashboard_sub: 'Gérez votre flotte, vos réservations, vos tarifs et vos clients.',
      manage_cars: 'Gérer les voitures',
      manage_cars_desc: 'Ajoutez ou modifiez les voitures, les tarifs et les remises (5+ jours), ou désactivez-les.',
      manage_requests: 'Demandes de location',
      manage_requests_desc: 'Consultez les demandes, choisissez le prix final et approuvez ou refusez.',
      manage_users: 'Utilisateurs',
      manage_users_desc: 'Gérez les comptes utilisateurs et administrateurs.',
      active_rentals_title: 'Locations actives',
      active_rentals_desc: 'Suivez les locations approuvées en cours et à venir.',

      // Admin Cars
      car_management: 'Gestion des voitures',
      car_management_sub: 'Modifiez les tarifs, les taux de remise (5+ jours) et la disponibilité.',
      add_new_car: 'Ajouter une voiture',
      refresh: 'Actualiser',
      col_id: 'ID',
      col_image: 'Image',
      col_car_name: 'Voiture',
      col_description: 'Description',
      col_price: 'Prix/Jour (DT)',
      col_status: 'Statut',
      col_bookings: 'Réservations',
      col_actions: 'Actions & Taux',
      enabled: 'Disponible',
      disabled: 'Désactivée',
      edit: 'Modifier',
      disable: 'Désactiver',
      enable: 'Activer',
      delete: 'Supprimer',
      save_car: 'Enregistrer',
      cancel: 'Annuler',
      rate_label: 'Taux 5+j',
      discount_help: 'Appliqué automatiquement dès 5 jours de location (0% en dessous de 5 jours).',
      preview_5d: 'Exemple 5 jours',
      no_bookings: 'Aucune réservation',
      booked_count: 'réservé(s)',
      final_price: 'Prix final (DT)',
      save_price: 'Enregistrer prix',
      custom_price: 'Prix personnalisé par l’admin',
      price_updated: 'Prix mis à jour !',
      car_disabled_msg: 'Voiture désactivée et masquée côté client.',
      car_enabled_msg: 'Voiture activée et visible pour les clients.',
    },

    ar: {
      // Brand & Nav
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

      // Hero & Search
      hero_title: 'اختر السيارة المناسبة لرحلتك',
      hero_subtitle: 'حجز سهل، أسعار واضحة، وتخفيض 5% عند الكراء لمدة 5 أيام أو أكثر.',
      start_date: 'تاريخ البداية',
      end_date: 'تاريخ النهاية',
      pickup_location: 'مكان التسليم',
      select_pickup: 'اختر مكان التسليم',
      pickup_help: 'أين تفضل استلام السيارة؟',
      search_cars: 'ابحث عن السيارات المتاحة',
      reset: 'إعادة ضبط',
      available_cars: 'السيارات المتاحة',
      select_vehicle_sub: 'اختر من بين سياراتنا الموثوقة والمريحة.',
      no_cars_title: 'لا توجد سيارات متاحة',
      no_cars_desc: 'لا توجد سيارات شاغرة في هذه التواريخ. جرّب فترة أخرى.',
      try_diff_dates: 'تجربة تواريخ أخرى',
      loading_cars: 'جارٍ تحميل السيارات...',
      select_start_prompt: 'يرجى اختيار تاريخ البداية',
      select_end_prompt: 'يرجى اختيار تاريخ النهاية',
      rental_period: 'المدة',
      days_discount_hint: 'تخفيض 5% لـ 5 أيام أو أكثر',
      discount_applied: 'تم تطبيق تخفيض 5%',
      no_discount_badge: 'تخفيض 0%',
      available_selected: 'متاحة في هذه التواريخ',
      available_today: 'متاحة اليوم',
      booked_today: 'محجوزة اليوم',
      disabled_by_admin: 'غير متاحة',
      rent_now: 'احجز الآن',
      check_availability: 'تحقق من التواريخ',
      not_available: 'غير متاحة',
      total_label: 'المجموع',
      original_label: 'بدلاً من',
      you_save: 'توفير',
      per_day: '/يوم',
      days_word: 'أيام',
      day_word: 'يوم',
      pickup_label: 'التسليم',
      booked_dates: 'التواريخ المحجوزة',
      view_booked_dates: 'عرض التواريخ المحجوزة',
      loc_main: 'المكتب الرئيسي - وسط المدينة',
      loc_airport: 'فرع المطار',
      loc_city: 'وسط المدينة',
      loc_north: 'المحطة الشمالية',
      loc_other: 'مكان آخر (وضّحه في العنوان)',

      // Rent page
      complete_rental: 'إتمام طلب الكراء',
      complete_rental_sub: 'أدخل بياناتك وسنتواصل معك قريباً لتأكيد الحجز.',
      your_info: 'بياناتك الشخصية',
      full_name: 'الاسم الكامل',
      phone_number: 'رقم الهاتف',
      phone_hint: 'أدخل 8 أرقام بالضبط (مثال: 12345678)',
      address: 'العنوان',
      submit_request: 'إرسال طلب الكراء',
      processing: 'جارٍ الإرسال...',
      duration: 'المدة',
      discount_rate: 'نسبة التخفيض',
      total_price: 'السعر النهائي',
      regular_price: 'السعر العادي',

      // Check rental page
      check_booking_title: 'متابعة حالة حجزك',
      check_booking_sub: 'أدخل رقم هاتفك للاطلاع على تفاصيل وحالة طلبك.',
      check_status_btn: 'تحقق من الحالة',

      // Login
      admin_login: 'تسجيل دخول الإدارة',
      email: 'البريد الإلكتروني',
      password: 'كلمة المرور',
      sign_in: 'دخول',

      // Admin Dashboard
      dashboard_title: 'لوحة تحكم الإدارة',
      dashboard_sub: 'إدارة السيارات والحجوزات والأسعار والعملاء من مكان واحد.',
      manage_cars: 'إدارة السيارات',
      manage_cars_desc: 'إضافة وتعديل السيارات وتغيير الأسعار ونسب التخفيض أو تعطيل السيارة.',
      manage_requests: 'طلبات الكراء',
      manage_requests_desc: 'مراجعة الطلبات الجديدة وتحديد السعر النهائي والموافقة أو الرفض.',
      manage_users: 'المستخدمون',
      manage_users_desc: 'عرض وإدارة حسابات المستخدمين والمسؤولين.',
      active_rentals_title: 'الحجوزات النشطة',
      active_rentals_desc: 'متابعة الحجوزات المعتمدة الجارية والقادمة.',

      // Admin Cars
      car_management: 'إدارة السيارات',
      car_management_sub: 'تحكم في الأسعار اليومية ونسبة التخفيض (5+ أيام) وحالة التوفر.',
      add_new_car: 'إضافة سيارة جديدة',
      refresh: 'تحديث',
      col_id: 'الرقم',
      col_image: 'الصورة',
      col_car_name: 'السيارة',
      col_description: 'الوصف',
      col_price: 'السعر/اليوم (د.ت)',
      col_status: 'الحالة',
      col_bookings: 'الحجوزات',
      col_actions: 'الإجراءات والنسبة',
      enabled: 'متاحة',
      disabled: 'معطّلة',
      edit: 'تعديل',
      disable: 'تعطيل',
      enable: 'تفعيل',
      delete: 'حذف',
      save_car: 'حفظ السيارة',
      cancel: 'إلغاء',
      rate_label: 'نسبة 5+أ',
      discount_help: 'يُطبق تلقائياً عند الكراء لـ 5 أيام أو أكثر (0% لأقل من 5 أيام).',
      preview_5d: 'مثال 5 أيام',
      no_bookings: 'لا توجد حجوزات',
      booked_count: 'محجوز',
      final_price: 'السعر النهائي (د.ت)',
      save_price: 'حفظ السعر',
      custom_price: 'سعر محدد من الإدارة',
      price_updated: 'تم تحديث السعر!',
      car_disabled_msg: 'تم تعطيل السيارة ولن تظهر كمتاحة.',
      car_enabled_msg: 'تم تفعيل السيارة وهي متاحة الآن للعملاء.',
    },
  };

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
    return (
      (TRANSLATIONS[lang] && TRANSLATIONS[lang][key]) ||
      TRANSLATIONS.en[key] ||
      fallback ||
      key
    );
  }

  function applyDirection(lang) {
    const html = document.documentElement;
    html.setAttribute('lang', lang);
    html.setAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr');
    if (lang === 'ar') {
      document.body.classList.add('rtl-active');
    } else {
      document.body.classList.remove('rtl-active');
    }
  }

  function translateDOM(lang) {
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      const val = TRANSLATIONS[lang] && TRANSLATIONS[lang][key];
      if (!val) return;
      const icon = el.querySelector('i');
      if (icon && el.childNodes.length > 1) {
        // Keep FontAwesome icon intact
        const iconHtml = icon.outerHTML;
        el.innerHTML = `${iconHtml} ${val}`;
      } else {
        el.textContent = val;
      }
    });

    document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
      const key = el.getAttribute('data-i18n-placeholder');
      const val = TRANSLATIONS[lang] && TRANSLATIONS[lang][key];
      if (val) el.setAttribute('placeholder', val);
    });

    document.querySelectorAll('[data-i18n-title]').forEach((el) => {
      const key = el.getAttribute('data-i18n-title');
      const val = TRANSLATIONS[lang] && TRANSLATIONS[lang][key];
      if (val) el.setAttribute('title', val);
    });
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
      // Login / standalone pages
      switcher.classList.add('lang-switcher-floating');
      document.body.appendChild(switcher);
    }
  }

  window.i18n = { t, setLanguage, getLang: getSavedLang, translateDOM, TRANSLATIONS };
  window.CURRENT_LANG = getSavedLang();

  document.addEventListener('DOMContentLoaded', () => {
    injectLanguageSwitcher();
    setLanguage(window.CURRENT_LANG);
  });
})();
