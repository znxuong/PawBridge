import React, { createContext, useContext, useEffect, useState } from 'react';

const STORAGE_KEY = 'pawbridge.lang';

const messages = {
  vi: {
    // Nav & Footer
    navAbout: 'Giới thiệu',
    navAdopt: 'Nhận nuôi',
    navRescue: 'Cứu hộ',
    navGuides: 'Cẩm nang',
    navAdmin: 'Quản trị',
    ctaAdoptNow: 'Nhận nuôi ngay',
    ctaReportRescue: 'Báo cứu hộ',
    ctaBackHome: 'Về trang chủ',
    footerTagline: 'Cứu hộ và nhận nuôi thú cưng',
    footerBrowse: 'Xem thú cưng',
    footerAdmin: 'Trang quản trị',
    footerCredits: 'Nguồn ảnh',

    // Hero
    heroTitle1: 'Tìm Người Bạn Đồng Hành Mới.',
    heroTitle2: 'Nhận Nuôi Thú Cưng Hôm Nay!',
    heroSub: 'Gặp gỡ các bé thú cưng được cứu hộ và tìm một người bạn phù hợp với mái ấm và nhịp sống của bạn.',
    heroCta: 'Gặp gỡ các bé',
    statWaiting: 'Đang chờ mái ấm',
    statAdopted: 'Đã nhận nuôi năm qua',
    statRescued: 'Đã được cứu hộ',

    // Home sections
    exploreTitle: 'Khám phá theo loài thú cưng',
    seeAllPets: 'Xem tất cả',
    speciesNames: {
      dog: 'Chó', cat: 'Mèo', rabbit: 'Thỏ', bird: 'Chim', hamster: 'Hamster', tortoise: 'Rùa',
    },
    howTitle: 'Quy trình nhận nuôi',
    howIntro: 'PawBridge đồng hành cùng các trạm cứu hộ chăm sóc thú cưng và kết nối chúng với gia đình mới. Hãy khám phá danh sách thú cưng hoặc báo tin khi gặp động vật cần giúp đỡ.',
    howSteps: [
      ['Tìm bé phù hợp', 'Đọc hồ sơ từng bé và cân nhắc nhu cầu chăm sóc hằng ngày.'],
      ['Gửi đơn nhận nuôi', 'Chia sẻ với trạm về không gian sống và kinh nghiệm chăm sóc của bạn.'],
      ['Gặp gỡ & đón bé', 'Hẹn lịch đến trạm làm quen và chuẩn bị đón bé về nhà mới.'],
    ],
    browseAdoptable: 'Xem danh sách nhận nuôi',
    rescueJourneyTitle: 'Từ cứu hộ đến mái ấm mới',
    rescueJourneyIntro: 'Những gì diễn ra ngay sau khi có người gửi báo cáo về một bé cần giúp đỡ.',
    rescueStages: [
      ['Tiếp nhận tin báo', 'Người dùng gửi vị trí trên bản đồ cùng mô tả tình trạng của thú cưng.'],
      ['Trạm cứu hộ kiểm tra', 'Đội cứu hộ tiếp nhận, điều phối đến hiện trường và cập nhật quá trình chăm sóc.'],
      ['Sẵn sàng tìm nhà mới', 'Khi sức khỏe ổn định, trạm công bố hồ sơ để cộng đồng đăng ký nhận nuôi.'],
    ],
    rescueBandTitle: 'Bạn thấy thú cưng đang cần giúp đỡ?',
    rescueBandSub: 'Ghim vị trí trên bản đồ và mô tả tình trạng của bé để đội cứu hộ hỗ trợ kịp thời.',
    beforeApplyTitle: 'Trước khi gửi đơn nhận nuôi',
    beforeApplyIntro: 'Một vài thông tin về gia đình và sinh hoạt hằng ngày sẽ giúp trạm ghép đôi phù hợp nhất.',
    beforeApplyItems: [
      ['Thành viên gia đình', 'Ai sống cùng bạn và hiện nhà có đang nuôi thú cưng nào khác không.'],
      ['Không gian sống', 'Nơi bé sẽ nghỉ ngơi, vui chơi hoặc khu vực chuồng nuôi an toàn.'],
      ['Lịch sinh hoạt', 'Ai sẽ cho ăn, vận động và chăm sóc bé khi bạn bận hoặc đi vắng.'],
    ],
    guidesTitle: 'Chuẩn bị đón thú cưng về nhà',
    guides: [
      ['Chuẩn bị ngày đầu yên tĩnh', 'Sẵn nước sạch, chỗ nghỉ êm ái và thức ăn quen thuộc. Hãy để bé tự do khám phá và lại gần khi thấy an toàn.'],
      ['Chọn bé hợp nhịp sống', 'Cân nhắc thời gian chăm sóc, không gian, chi phí và phòng khám thú y gần nhà phù hợp với từng loài.'],
      ['Chuẩn bị chuồng nuôi an toàn', 'Với chim, bò sát và thú nhỏ, hãy hỏi trạm về kích thước chuồng, nhiệt độ, đèn sưởi và đồ chơi trước khi đón bé.'],
    ],
    faqTitle: 'Câu hỏi thường gặp',
    faqs: [
      ['Tôi có thể nhận nuôi các loài khác ngoài chó mèo không?', 'Có. Bạn có thể xem thêm thỏ, chim, hamster và rùa trong danh mục nhận nuôi.'],
      ['Điều gì xảy ra sau khi tôi nộp đơn?', 'Trạm cứu hộ sẽ xem xét đơn, trao đổi thêm nếu cần và hẹn lịch gặp trực tiếp trước khi bàn giao.'],
      ['Làm sao để báo một ca cứu hộ?', 'Nhấn "Báo cứu hộ", chọn vị trí trên bản đồ và mô tả tình trạng. Tin báo sẽ chuyển thẳng đến đội cứu hộ.'],
    ],

    // Rescue modal
    rescueModalTitle: 'Báo ca cứu hộ',
    rescueReceived: (id, st) => `Đã tiếp nhận báo cáo #${id}. Trạng thái: ${st}. Đội cứu hộ sẽ kiểm tra và xử lý sớm.`,
    animalTypeLabel: 'Loài động vật',
    animalTypePlaceholder: 'VD: Mèo con, chó cỏ, thỏ...',
    locationMapLabel: 'Vị trí (nhấp vào bản đồ bên dưới để ghim)',
    locationPlaceholder: 'Nhấp trên bản đồ hoặc nhập địa chỉ',
    conditionLabel: 'Tình trạng hiện tại',
    sending: 'Đang gửi…',
    submitReport: 'Gửi báo cáo cứu hộ',

    // Adopt page
    adoptSearchPetType: 'Loài thú cưng',
    adoptAllPets: 'Tất cả loài',
    adoptSearchBreed: 'Giống',
    adoptAllBreeds: 'Tất cả giống',
    adoptSaved: n => `Đã lưu (${n})`,
    adoptFindPets: 'Tìm kiếm',
    adoptHeading: 'Các bé đang tìm mái ấm',
    adoptCount: n => `${String(n).padStart(2, '0')} bé`,
    adoptLoading: 'Đang tải danh sách thú cưng…',
    adoptTryAgain: 'Thử lại',
    adoptViewStory: 'Xem hồ sơ →',
    adoptEmpty: 'Hiện chưa có bé nào sẵn sàng nhận nuôi. Vui lòng quay lại sau.',
    adoptNoMatchSaved: 'Không có bé đã lưu nào khớp với bộ lọc.',
    adoptNoMatch: 'Không tìm thấy bé nào khớp với bộ lọc.',
    statusLabels: { AVAILABLE: 'Đang tìm nhà', RESERVED: 'Đã giữ chỗ', ADOPTED: 'Đã nhận nuôi' },
    drawerSpecies: 'Loài',
    drawerBreed: 'Giống',
    drawerNotReported: 'Chưa cập nhật',
    drawerStatus: 'Trạng thái',
    drawerPetId: 'Mã hồ sơ',
    drawerRequestTitle: 'Đăng ký nhận nuôi',
    drawerClosed: 'Bé hiện không còn tiếp nhận đơn mới.',
    drawerSubmitted: (id, st) => `Đã gửi đơn #${id}. Trạng thái: ${st}. Trạm cứu hộ sẽ liên hệ với bạn.`,
    fieldFullName: 'Họ và tên',
    fieldEmail: 'Email',
    fieldPhone: 'Số điện thoại',
    fieldAddress: 'Địa chỉ',
    fieldOptional: '(không bắt buộc)',
    submitRequest: 'Gửi đơn nhận nuôi',

    // Admin page
    adminTitle: 'Trung tâm quản trị PawBridge',
    adminSub: 'Điều phối cứu hộ trên bản đồ, quản lý hồ sơ thú nuôi, đội cứu hộ, người dùng và xét duyệt đơn nhận nuôi trực tiếp từ hệ thống Microservices.',
    adminRefresh: 'Làm mới dữ liệu',
    adminLoading: 'Đang tải...',
    adminViewPublic: 'Xem trang khách',
    kpiPets: 'Thú nuôi trong hệ thống',
    kpiPetsSub: n => `${n} bé đang tìm nhà (AVAILABLE)`,
    kpiRescues: 'Báo cáo & Đội cứu hộ',
    kpiRescuesSub: (open, teams) => `${open} ca chờ xử lý · ${teams} đội cứu hộ`,
    kpiUsers: 'Người dùng & Đơn nhận nuôi',
    kpiUsersSub: (reqs, pend) => `${reqs} đơn (${pend} chờ duyệt)`,
    kpiNotif: 'Thông báo sự kiện (AMQP)',
    kpiNotifSub: 'Ghi nhận bởi notification-service',
    tabMap: 'Bản đồ cứu hộ',
    tabPets: 'Quản lý thú nuôi',
    tabRescues: 'Đội & Ca cứu hộ',
    tabUsers: 'Người dùng & Đơn nhận nuôi',
    mapTitle: 'Bản đồ điểm cứu hộ trực tuyến',
    mapHint: 'Nhấp vào bản đồ để ghim tọa độ mới',
    legendHQ: 'Trạm PawBridge HQ',
    legendOpen: 'Ca chờ cứu hộ',
    legendDone: 'Đã cứu hộ xong',
    legendPin: 'Điểm vừa ghim',
    quickReportTitle: 'Tạo báo cáo nhanh từ bản đồ',
    quickReportSubmit: 'Gửi & Ghim lên bản đồ',
    reportListTitle: n => `Danh sách điểm báo cáo (${n})`,
  },

  en: {
    // Nav & Footer
    navAbout: 'About',
    navAdopt: 'Adopt',
    navRescue: 'Rescue',
    navGuides: 'Guides',
    navAdmin: 'Admin',
    ctaAdoptNow: 'Adopt Now',
    ctaReportRescue: 'Report a rescue',
    ctaBackHome: 'Back to Home',
    footerTagline: 'Pet rescue and adoption',
    footerBrowse: 'Browse pets',
    footerAdmin: 'Admin portal',
    footerCredits: 'Photo credits',

    // Hero
    heroTitle1: 'Find Your New Best Friend.',
    heroTitle2: 'Adopt a Pet Today!',
    heroSub: 'Meet rescued pets of all kinds and find a companion who fits your home and your life.',
    heroCta: 'Meet Our Pets',
    statWaiting: 'Waiting for home',
    statAdopted: 'Adopted last year',
    statRescued: 'Rescued',

    // Home sections
    exploreTitle: 'Explore by pet type',
    seeAllPets: 'See all pets',
    speciesNames: {
      dog: 'Dogs', cat: 'Cats', rabbit: 'Rabbits', bird: 'Birds', hamster: 'Hamsters', tortoise: 'Tortoises',
    },
    howTitle: 'How adoption works',
    howIntro: 'PawBridge helps shelters care for rescued pets and connect them with new homes. Explore the adoption directory or report an animal that needs help.',
    howSteps: [
      ['Find a match', 'Read each profile and consider what the pet needs day to day.'],
      ['Send an application', 'Tell the shelter about your home and experience caring for pets.'],
      ['Meet your pet', 'Arrange a visit with the shelter and get ready to bring your pet home.'],
    ],
    browseAdoptable: 'Browse adoptable pets',
    rescueJourneyTitle: 'From rescue to a new home',
    rescueJourneyIntro: 'Here’s what happens after someone reports an animal that needs help.',
    rescueStages: [
      ['A concern is reported', 'A member of the public pins the animal’s location on the map and describes its condition.'],
      ['The shelter checks the report', 'Staff review the information and update the case as they arrange care.'],
      ['The pet becomes ready for adoption', 'When the shelter confirms the animal is ready, they publish a profile in the adoption directory.'],
    ],
    rescueBandTitle: 'Found a pet that needs help?',
    rescueBandSub: 'Pin where you saw the animal on the map and describe its condition.',
    beforeApplyTitle: 'Before you apply',
    beforeApplyIntro: 'A few details about your home and routine help the shelter understand what kind of match will work.',
    beforeApplyItems: [
      ['Your household', 'Who lives with you, including any pets already at home.'],
      ['Your space', 'Where the animal will rest, play or live in its enclosure.'],
      ['Your daily routine', 'Who’ll handle feeding, exercise and care when you’re away.'],
    ],
    guidesTitle: 'Getting ready to adopt',
    guides: [
      ['Set up a quiet first day', 'Prepare fresh water, a safe resting area and familiar food. Give your pet time to explore and let them approach you when ready.'],
      ['Choose a pet that fits your routine', 'Think about daily care, space, noise, costs and access to a vet who sees that species. Ask the shelter about any special needs.'],
      ['Prepare a safe enclosure', 'For birds, reptiles and small pets, ask the shelter about enclosure size, temperature, lighting and enrichment before bringing your pet home.'],
    ],
    faqTitle: 'Frequently asked questions',
    faqs: [
      ['Can I adopt pets other than dogs and cats?', 'Yes. Browse the categories to see rabbits, birds, small mammals and reptiles in the adoption directory.'],
      ['What happens after I apply?', 'The shelter reviews the application, asks any follow-up questions and arranges a meeting before confirming adoption.'],
      ['How do I report a pet that needs help?', 'Use Report a rescue to pin the animal’s location and condition. The report goes straight to the rescue service.'],
    ],

    // Rescue modal
    rescueModalTitle: 'Report a rescue',
    rescueReceived: (id, st) => `Report #${id} received. Status: ${st}. The rescue team will review it.`,
    animalTypeLabel: 'Animal type',
    animalTypePlaceholder: 'For example, a rabbit',
    locationMapLabel: 'Location (click map below to pin)',
    locationPlaceholder: 'Click on the map or enter address',
    conditionLabel: 'Condition',
    sending: 'Sending…',
    submitReport: 'Submit report',

    // Adopt page
    adoptSearchPetType: 'Pet type',
    adoptAllPets: 'All pets',
    adoptSearchBreed: 'Breed',
    adoptAllBreeds: 'All breeds',
    adoptSaved: n => `Saved (${n})`,
    adoptFindPets: 'Find pets',
    adoptHeading: 'Pets available for adoption',
    adoptCount: n => `${String(n).padStart(2, '0')} ${n === 1 ? 'companion' : 'companions'}`,
    adoptLoading: 'Loading companions…',
    adoptTryAgain: 'Try again',
    adoptViewStory: 'View Story →',
    adoptEmpty: 'No pets are available right now. Please check back later.',
    adoptNoMatchSaved: 'No saved pets match these filters.',
    adoptNoMatch: 'No companions match these filters.',
    statusLabels: { AVAILABLE: 'Available', RESERVED: 'Reserved', ADOPTED: 'Adopted' },
    drawerSpecies: 'Species',
    drawerBreed: 'Breed',
    drawerNotReported: 'Not reported',
    drawerStatus: 'Status',
    drawerPetId: 'Pet ID',
    drawerRequestTitle: 'Request to Adopt',
    drawerClosed: 'This pet is no longer accepting new requests.',
    drawerSubmitted: (id, st) => `Request #${id} sent. Status: ${st}. The shelter will review it and contact you.`,
    fieldFullName: 'Full Name',
    fieldEmail: 'Email',
    fieldPhone: 'Phone',
    fieldAddress: 'Address',
    fieldOptional: '(optional)',
    submitRequest: 'Submit request',

    // Admin page
    adminTitle: 'PawBridge Admin Center',
    adminSub: 'Coordinate rescues on the live map, manage pets, rescue teams, adopters and adoption approvals directly across Microservices.',
    adminRefresh: 'Refresh data',
    adminLoading: 'Loading...',
    adminViewPublic: 'Public view',
    kpiPets: 'Total Pets',
    kpiPetsSub: n => `${n} available for adoption`,
    kpiRescues: 'Rescue Reports & Teams',
    kpiRescuesSub: (open, teams) => `${open} open reports · ${teams} teams`,
    kpiUsers: 'Adopters & Applications',
    kpiUsersSub: (reqs, pend) => `${reqs} requests (${pend} pending)`,
    kpiNotif: 'Event Notifications (AMQP)',
    kpiNotifSub: 'Processed by notification-service',
    tabMap: 'Rescue Map',
    tabPets: 'Manage Pets',
    tabRescues: 'Teams & Rescues',
    tabUsers: 'Users & Adoptions',
    mapTitle: 'Live Rescue Map',
    mapHint: 'Click anywhere on the map to pin coordinates',
    legendHQ: 'PawBridge Shelter HQ',
    legendOpen: 'Open Rescue',
    legendDone: 'Rescued',
    legendPin: 'Pinned Point',
    quickReportTitle: 'Quick Rescue Report from Map',
    quickReportSubmit: 'Submit & Pin on Map',
    reportListTitle: n => `Rescue Reports (${n})`,
  },
};

const I18nContext = createContext({
  lang: 'vi',
  setLang: () => {},
  t: messages.vi,
});

function readInitialLang() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'vi' || saved === 'en') return saved;
  } catch {}
  return 'vi';
}

export function I18nProvider({ children }) {
  const [lang, setLang] = useState(readInitialLang);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, lang);
      document.documentElement.lang = lang;
    } catch {}
  }, [lang]);

  return (
    <I18nContext.Provider value={{ lang, setLang, t: messages[lang] || messages.vi }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  return useContext(I18nContext);
}
