// 期末範圍只存原題 ID。遠征存檔用固定範圍名稱，不依賴題本順序。
window.EyeFinal = (() => {
  const units = {
  "視網膜": {
    "分層、細胞與發育": [
      "s114-eye-ans-exam106-u10-q0005",
      "s114-eye-ans-exam106-u10-q0036",
      "s114-eye-ans-exam107-u10-q0051",
      "s114-eye-ans-exam107-u10-q0072",
      "s114-eye-ans-exam108-u10-q0092",
      "s114-eye-ans-exam108-u10-q0096",
      "s114-eye-ans-exam108-u10-q0101",
      "s114-eye-ans-exam108-u10-q0105",
      "s114-eye-ans-exam108-u10-q0109",
      "s114-eye-ans-exam109-u10-q0126",
      "s114-eye-ans-exam109-u10-q0140",
      "s114-eye-ans-exam109-u10-q0145",
      "s114-eye-ans-exam110-u10-q0165",
      "s114-eye-ans-exam111-u10-q0184",
      "s114-eye-ans-exam112-u10-q0198",
      "s114-eye-ans-exam112-u10-q0203",
      "s114-eye-ans-exam114-u10-q0239",
      "s114-eye-ans-exam114-u10-q0246",
      "s114-eye-ans-exam109-u11-q0117",
      "s114-eye-ans-exam109-u11-q0131",
      "s114-eye-ans-exam110-u11-q0156",
      "s114-eye-ans-exam111-u11-q0192",
      "s114-eye-ans-exam113-u11-q0216",
      "s114-eye-ans-exam113-u11-q0227",
      "eye115-retina-106-10",
      "eye115-retina-106-128",
      "eye115-retina-107-14",
      "eye115-retina-107-34",
      "eye115-retina-107-128",
      "eye115-retina-107-302",
      "eye115-retina-107-310",
      "eye115-retina-107-313",
      "eye115-lens-112-14",
      "eye115-retina-109-321",
      "eye115-retina-111-202",
      "eye-moex-115-109-3",
      "eye-moex-115-109-14",
      "eye-moex-115-109-15",
      "eye-zeng-retina-2026-1"
    ],
    "色素上皮、屏障與分層供血": [
      "s114-eye-ans-exam106-u10-q0003",
      "s114-eye-ans-exam106-u10-q0004",
      "s114-eye-ans-exam106-u10-q0020",
      "s114-eye-ans-exam107-u10-q0052",
      "s114-eye-ans-exam107-u10-q0058",
      "s114-eye-ans-exam108-u10-q0083",
      "s114-eye-ans-exam108-u10-q0090",
      "s114-eye-ans-exam109-u10-q0112",
      "s114-eye-ans-exam110-u10-q0166",
      "s114-eye-ans-exam112-u10-q0210",
      "s114-eye-ans-exam112-u10-q0211",
      "s114-eye-ans-exam113-u10-q0214",
      "s114-eye-ans-exam114-u10-q0231",
      "s114-eye-ans-exam111-u11-q0181",
      "s114-eye-ans-exam109-u13-q0125",
      "eye115-exam-blood-retina-106-302",
      "eye115-exam-blood-retina-108-15",
      "eye115-retina-107-1",
      "eye115-retina-111-1",
      "eye115-retina-111-15",
      "eye115-retina-114-14",
      "eye-quiz-blood-supply-2",
      "eye-quiz-blood-supply-8",
      "eye-moex-115-109-16",
      "eye-zeng-retina-2026-3",
      "eye-zeng-retina-2026-4",
      "eye-zeng-retina-2026-7",
      "s114-eye-ans-exam109-u13-q0124",
      "s114-eye-ans-exam109-u13-q0121"
    ],
    "感光細胞、色覺與光轉導": [
      "s114-eye-ans-exam106-u11-q0007",
      "s114-eye-ans-exam106-u11-q0008",
      "s114-eye-ans-exam106-u11-q0021",
      "s114-eye-ans-exam106-u11-q0028",
      "s114-eye-ans-exam106-u11-q0033",
      "s114-eye-ans-exam106-u11-q0037",
      "s114-eye-ans-exam107-u11-q0040",
      "s114-eye-ans-exam107-u11-q0061",
      "s114-eye-ans-exam107-u11-q0074",
      "s114-eye-ans-exam108-u11-q0082",
      "s114-eye-ans-exam108-u11-q0086",
      "s114-eye-ans-exam108-u11-q0102",
      "s114-eye-ans-exam109-u11-q0118",
      "s114-eye-ans-exam109-u11-q0119",
      "s114-eye-ans-exam109-u11-q0133",
      "s114-eye-ans-exam109-u11-q0141",
      "s114-eye-ans-exam109-u11-q0150",
      "s114-eye-ans-exam110-u11-q0164",
      "s114-eye-ans-exam110-u11-q0167",
      "s114-eye-ans-exam110-u11-q0173",
      "s114-eye-ans-exam111-u11-q0183",
      "s114-eye-ans-exam111-u11-q0186",
      "s114-eye-ans-exam111-u11-q0193",
      "s114-eye-ans-exam112-u11-q0202",
      "s114-eye-ans-exam113-u11-q0219",
      "s114-eye-ans-exam114-u11-q0247",
      "s114-eye-ans-exam106-u12-q0018",
      "s114-eye-ans-exam107-u12-q0067",
      "s114-eye-ans-exam108-u12-q0093",
      "s114-eye-ans-exam108-u12-q0110",
      "s114-eye-ans-exam113-u12-q0226",
      "eye115-retina-106-18",
      "eye115-retina-108-129",
      "eye115-retina-108-319",
      "eye115-retina-108-345",
      "eye115-retina-109-114",
      "eye115-retina-109-123",
      "eye115-retina-110-35",
      "eye115-retina-111-231",
      "eye115-retina-113-35",
      "eye-moex-115-109-30",
      "eye115-retina-106-227",
      "eye115-retina-106-326",
      "eye-zeng-retina-2026-2"
    ],
    "黃斑、視盤與視野": [
      "s114-eye-ans-exam106-u10-q0027",
      "s114-eye-ans-exam107-u10-q0073",
      "s114-eye-ans-exam108-u10-q0095",
      "s114-eye-ans-exam109-u10-q0146",
      "s114-eye-ans-exam109-u10-q0151",
      "s114-eye-ans-exam110-u10-q0155",
      "s114-eye-ans-exam113-u10-q0228",
      "s114-eye-ans-exam114-u10-q0238",
      "s114-eye-ans-exam106-u11-q0006",
      "eye115-retina-107-29",
      "eye115-retina-107-315",
      "eye115-retina-108-118",
      "eye115-retina-110-14",
      "eyelab-exam-nerve-106-11",
      "eyelab-exam-nerve-106-103",
      "eye-moex-115-109-19",
      "eye-moex-115-109-28",
      "eye115-retina-109-325",
      "eye-zeng-retina-2026-5",
      "eye-zeng-retina-2026-6"
    ],
    "視網膜電生理": [
      "s114-eye-ans-exam107-u12-q0077",
      "s114-eye-ans-exam108-u12-q0106",
      "s114-eye-ans-exam109-u12-q0132",
      "s114-eye-ans-exam110-u12-q0163",
      "s114-eye-ans-exam110-u12-q0171",
      "s114-eye-ans-exam110-u12-q0172",
      "s114-eye-ans-exam113-u12-q0220",
      "s114-eye-ans-exam114-u12-q0237",
      "eye115-retina-107-131",
      "eye115-retina-108-133",
      "eye115-retina-111-28",
      "eye115-retina-113-219",
      "eye-moex-115-109-29",
      "eye115-retina-107-323"
    ],
    "剝離、裂孔與病變": [
      "s114-eye-ans-exam106-u10-q0016",
      "s114-eye-ans-exam110-u10-q0153",
      "eye115-lens-106-317",
      "eye115-lens-107-230",
      "eye115-lens-107-347",
      "eye115-lens-110-230",
      "eye115-lens-112-228",
      "eye115-lens-112-233",
      "eye115-lens-113-230",
      "eye115-lens-113-235",
      "eye115-lens-114-230",
      "eye115-retina-106-328",
      "eye115-retina-107-234",
      "eye115-retina-107-325",
      "eye115-retina-107-345",
      "eye115-retina-108-230",
      "eye115-retina-109-235",
      "eye115-retina-109-332",
      "eye115-retina-110-234",
      "eye115-retina-114-234",
      "eye-quiz-blood-supply-29",
      "lowvision-moex-115-109-31"
    ]
  },
  "神經支配與眼生理（一）": {
    "顱底孔洞與總腱環": [
      "s114-eye-ans-exam110-u13-q0170",
      "s114-eye-ans-exam111-u13-q0175",
      "eye115-exam-ans-trigeminal-106-202",
      "eye115-exam-ans-trigeminal-107-3",
      "eye115-exam-ans-trigeminal-107-8",
      "eye115-exam-ans-trigeminal-108-323",
      "eye115-exam-ans-trigeminal-109-315",
      "eye115-exam-ans-trigeminal-110-204",
      "eye115-exam-ans-trigeminal-110-216",
      "eye115-exam-ans-trigeminal-111-215",
      "eye115-exam-ans-trigeminal-113-32",
      "eye115-exam-ans-trigeminal-114-3",
      "eye115-exam-ans-trigeminal-114-5",
      "eyelab-exam-muscle-107-317",
      "eyelab-exam-muscle-109-133",
      "eyelab-exam-muscle-111-20",
      "eyelab-exam-muscle-114-18",
      "eyelab-s115b-orbit-exam-106-102",
      "eyelab-s115b-orbit-exam-106-112",
      "eyelab-s115b-orbit-exam-109-22",
      "eyelab-s115b-orbit-exam-113-7",
      "eyelab-exam-muscle-106-110",
      "eye-zeng-nerve-2026-1",
      "eye-zeng-nerve-2026-2",
      "eye-zeng-nerve-2026-3",
      "eye-zeng-nerve-2026-4"
    ],
    "腦幹、神經核與海綿竇": [
      "s114-eye-ans-exam107-u16-q0055",
      "eye115-exam-ans-clinical-106-5",
      "eye115-exam-ans-clinical-106-111",
      "eye115-exam-ans-clinical-108-20",
      "eye115-exam-ans-clinical-110-32",
      "eye-moex-115-109-21",
      "eye-zeng-nerve-2026-5"
    ],
    "眼外肌與神經分工": [
      "eye115-exam-ans-trigeminal-114-223",
      "eye115-exam-ans-clinical-106-107",
      "eye115-exam-ans-clinical-106-306",
      "eye115-exam-ans-clinical-106-307",
      "eye115-exam-ans-clinical-108-315",
      "eye115-exam-ans-clinical-110-19",
      "eye115-exam-ans-clinical-110-30",
      "eye115-exam-ans-clinical-110-31",
      "eye115-exam-ans-clinical-111-25",
      "eye115-exam-ans-clinical-113-20",
      "eye115-exam-ans-clinical-114-214",
      "eye115-innervation-109-323",
      "eyelab-exam-muscle-106-217",
      "eyelab-exam-muscle-106-313",
      "eyelab-exam-muscle-111-214",
      "eyelab-s115b-eom-exam-110-20",
      "eye-moex-115-109-32",
      "eyelab-exam-muscle-113-10",
      "eyelab-exam-muscle-106-13"
    ],
    "眼瞼與睜閉眼": [
      "eye115-exam-ans-pathways-107-105",
      "eye115-exam-ans-pathways-108-5",
      "eye115-exam-ans-pathways-108-208",
      "eye115-exam-ans-pathways-109-203",
      "eye115-exam-ans-pathways-111-32",
      "eye115-exam-ans-pathways-111-204",
      "eye115-exam-ans-clinical-111-26",
      "eye115-innervation-108-303",
      "eyelab-exam-muscle-108-27",
      "eye115-disputed-28"
    ]
  },
  "神經支配與眼生理（二）": {
    "腦神經、視神經與大腦皮質": [
      "s114-eye-ans-exam111-u11-q0187",
      "s114-eye-ans-exam106-u14-q0009",
      "s114-eye-ans-exam106-u14-q0015",
      "s114-eye-ans-exam106-u14-q0019",
      "s114-eye-ans-exam107-u14-q0053",
      "s114-eye-ans-exam107-u14-q0064",
      "s114-eye-ans-exam107-u14-q0075",
      "s114-eye-ans-exam108-u14-q0078",
      "s114-eye-ans-exam108-u14-q0081",
      "s114-eye-ans-exam108-u14-q0097",
      "s114-eye-ans-exam109-u14-q0113",
      "s114-eye-ans-exam110-u14-q0168",
      "s114-eye-ans-exam111-u14-q0179",
      "s114-eye-ans-exam112-u14-q0200",
      "eye115-exam-ans-clinical-106-316",
      "eye115-retina-106-129",
      "eye115-retina-107-217",
      "eye115-retina-109-18",
      "eye115-innervation-107-33",
      "eyelab-exam-nerve-106-15",
      "eyelab-exam-nerve-109-312",
      "eyelab-exam-nerve-113-212",
      "eye-moex-115-109-18",
      "eye115-retina-108-103"
    ],
    "動眼、滑車與外旋神經": [
      "eye115-exam-ans-pathways-109-223",
      "eye115-exam-ans-pathways-112-222",
      "eye115-exam-ans-trigeminal-107-324",
      "eye115-exam-ans-clinical-107-20",
      "eye115-exam-ans-clinical-107-31",
      "eye115-exam-ans-clinical-107-32",
      "eye115-exam-ans-clinical-107-133",
      "eye115-exam-ans-clinical-107-135",
      "eye115-exam-ans-clinical-107-223",
      "eye115-exam-ans-clinical-107-224",
      "eye115-exam-ans-clinical-108-13",
      "eye115-exam-ans-clinical-108-122",
      "eye115-exam-ans-clinical-108-131",
      "eye115-exam-ans-clinical-108-215",
      "eye115-exam-ans-clinical-109-32",
      "eye115-exam-ans-clinical-109-33",
      "eye115-exam-ans-clinical-109-232",
      "eye115-exam-ans-clinical-109-322",
      "eye115-exam-ans-clinical-110-222",
      "eye115-exam-ans-clinical-111-33",
      "eye115-exam-ans-clinical-112-22",
      "eye115-exam-ans-clinical-112-31",
      "eye115-exam-ans-clinical-112-33",
      "eye115-exam-ans-clinical-112-223",
      "eye115-exam-ans-clinical-112-232",
      "eye115-exam-ans-clinical-113-31",
      "eye115-exam-ans-clinical-113-222",
      "eye115-exam-ans-clinical-114-30",
      "eye115-exam-ans-clinical-114-31",
      "eye115-innervation-106-226",
      "optom2-exam-u8-111-43",
      "eye-moex-115-109-33",
      "eye115-exam-ans-clinical-107-134",
      "eyelab-exam-muscle-108-216",
      "eye-zeng-nerve-2026-6"
    ],
    "眼球運動與共軛肌": [
      "eye115-exam-ans-clinical-112-30",
      "eyelab-exam-muscle-106-26",
      "eyelab-exam-muscle-106-106",
      "eyelab-exam-muscle-106-108",
      "eyelab-exam-muscle-106-109",
      "eyelab-exam-muscle-106-216",
      "eyelab-exam-muscle-107-21",
      "eyelab-exam-muscle-107-124",
      "eyelab-exam-muscle-107-218",
      "eyelab-exam-muscle-108-318",
      "eyelab-exam-muscle-109-21",
      "eyelab-exam-muscle-109-313",
      "eyelab-exam-muscle-109-314",
      "eyelab-exam-muscle-111-6",
      "eyelab-exam-muscle-111-21",
      "eyelab-exam-muscle-111-22",
      "eyelab-exam-muscle-112-215",
      "eyelab-exam-muscle-113-214",
      "eyelab-exam-muscle-114-19",
      "eye-moex-115-109-22",
      "eyelab-exam-muscle-108-121",
      "eyelab-exam-muscle-109-214",
      "eyelab-exam-muscle-113-21"
    ],
    "三叉神經與角膜感覺": [
      "eye115-exam-ans-trigeminal-106-333",
      "eye115-exam-ans-trigeminal-108-222",
      "eye115-exam-ans-trigeminal-108-322",
      "eye115-exam-ans-trigeminal-109-10",
      "eye115-exam-ans-trigeminal-109-131",
      "eye115-exam-ans-trigeminal-109-222",
      "eye115-exam-ans-trigeminal-109-306",
      "eye115-exam-ans-trigeminal-110-221",
      "eye115-exam-ans-trigeminal-110-223",
      "eye115-exam-cornea-supply-106-205",
      "eye115-exam-cornea-supply-108-33",
      "eye115-exam-cornea-supply-111-31",
      "eye115-exam-cornea-supply-112-8",
      "eye-moex-115-109-31",
      "s114-eye-ans-exam109-u16-q0134",
      "eye115-exam-ans-pathways-114-222",
      "eye115-disputed-31"
    ],
    "顏面神經與淚腺": [
      "s114-eye-ans-exam107-u17-q0059",
      "s114-eye-ans-exam109-u17-q0144",
      "s114-eye-ans-exam112-u17-q0201",
      "s114-eye-ans-exam113-u17-q0225",
      "eye115-exam-ans-pathways-107-26",
      "eye115-exam-ans-pathways-108-32",
      "eye115-exam-ans-pathways-111-222",
      "eye115-exam-ans-pathways-111-224",
      "eye115-exam-ans-pathways-113-26",
      "eye115-exam-ans-pathways-113-218",
      "eye115-exam-ans-pathways-114-221",
      "eye115-exam-ans-clinical-108-223",
      "eye115-exam-cornea-supply-114-29",
      "eye115-innervation-108-132",
      "s114-eye-ans-exam109-u17-q0139",
      "s114-eye-ans-exam111-u17-q0191",
      "eye-moex-115-109-26"
    ],
    "瞳孔反射、調節與自律神經": [
      "eye115-exam-ans-reflex-107-309",
      "eye115-exam-ans-reflex-106-334",
      "eye115-exam-ans-reflex-107-221",
      "eye115-exam-ans-reflex-107-321",
      "s114-eye-ans-exam107-u16-q0046",
      "eye115-exam-ans-pathways-108-219",
      "eye115-exam-ans-pathways-108-22",
      "s114-eye-ans-exam108-u14-q0085",
      "eye115-exam-ans-basics-108-128",
      "eye115-exam-ans-pathways-109-218",
      "eye115-exam-ans-basics-109-219",
      "s114-eye-ans-exam109-u16-q0120",
      "s114-eye-ans-exam109-u16-q0116",
      "eye-moex-115-109-25",
      "eye-moex-115-109-27"
    ]
  },
  "角膜症狀與疾病": {
    "圓錐角膜與不規則散光": [
      "cornea-disease-q-4",
      "cornea-disease-q-7",
      "s114-optometry-exam111-u02-vh-op-4",
      "physopt-moex-115-109-6",
      "contact-moex-115-109-11"
    ],
    "失養、沉積與內皮病變": [
      "cornea-disease-q-1",
      "eye115-exam-cornea-layers-108-205",
      "eye115-exam-cornea-supply-107-206",
      "eye-moex-115-109-35",
      "eye-moex-115-109-9",
      "contact-moex-115-109-16"
    ],
    "感染、潰瘍與角膜症狀": [
      "cornea-disease-q-2",
      "cornea-disease-q-6",
      "cornea-disease-q-8",
      "cornea-disease-q-3",
      "cornea-disease-q-5",
      "eye-moex-115-109-7",
      "optometry-moex-115-109-21",
      "contact-moex-115-109-21",
      "lowvision-moex-115-109-27",
      "lowvision-moex-115-109-38",
      "lowvision-moex-115-109-33",
      "lowvision-moex-115-109-37"
    ]
  },
  "水晶體與玻璃體": {
    "水晶體構造、發育與代謝": [
      "eye115-exam-ans-reflex-106-204",
      "eye115-exam-ans-reflex-112-11",
      "eye115-lens-106-20",
      "eye115-lens-106-22",
      "eye115-lens-106-119",
      "eye115-lens-106-120",
      "eye115-lens-106-311",
      "eye115-lens-107-13",
      "eye115-lens-107-126",
      "eye115-lens-107-301",
      "eye115-lens-108-111",
      "eye115-lens-109-13",
      "eye115-lens-109-101",
      "eye115-lens-109-111",
      "eye115-lens-109-112",
      "eye115-lens-109-210",
      "eye115-lens-111-12",
      "eye115-lens-112-2",
      "eye115-lens-112-12",
      "eye115-lens-112-201",
      "eye115-lens-112-209",
      "eye115-lens-113-12",
      "physopt-s115b-u7-113-1",
      "eye-moex-115-109-13",
      "eye-fang-lens-2026-1",
      "eye-fang-lens-2026-2",
      "physopt-moex-115-109-35"
    ],
    "調節與老花": [
      "eye115-exam-ans-reflex-106-301",
      "eye115-exam-ans-reflex-106-312",
      "eye115-exam-ans-reflex-109-20",
      "eye115-exam-ans-reflex-110-217",
      "eye115-exam-ans-reflex-111-209",
      "physopt-s115b-u9-109-139",
      "physopt-s115b-u9-111-38",
      "s114-optometry-exam109-u09-opt-q0269",
      "physopt-moex-115-109-38",
      "physopt-moex-115-109-43",
      "physopt-moex-115-109-44"
    ],
    "白內障與術後變化": [
      "eye115-lens-106-232",
      "eye115-lens-106-332",
      "eye115-lens-107-12",
      "eye115-lens-107-112",
      "eye115-lens-107-209",
      "eye115-lens-107-227",
      "eye115-lens-107-228",
      "eye115-lens-107-308",
      "eye115-lens-108-10",
      "eye115-lens-108-227",
      "eye115-lens-108-301",
      "eye115-lens-108-349",
      "eye115-lens-108-350",
      "eye115-lens-109-328",
      "eye115-lens-110-224",
      "eye115-lens-111-34",
      "eye115-lens-111-35",
      "eye115-lens-112-34",
      "eye115-lens-112-227",
      "eye115-lens-113-209",
      "eye115-lens-114-227",
      "eye-moex-115-109-11"
    ],
    "懸韌帶與水晶體異位": [
      "eye115-lens-108-344",
      "eye115-lens-110-227",
      "eye115-lens-111-227",
      "eye115-aqueous-108-ts-309",
      "eye115-lens-113-2",
      "lowvision-moex-115-109-34"
    ],
    "玻璃體構造與附著": [
      "eye115-lens-106-135",
      "eye115-lens-106-327",
      "eye115-lens-107-118",
      "eye115-lens-107-311",
      "eye115-lens-108-16",
      "eye115-lens-108-112",
      "eye115-lens-108-116",
      "eye115-lens-109-2",
      "eye115-lens-109-116",
      "eye115-lens-110-1",
      "eye115-lens-110-210",
      "eye115-lens-112-210",
      "eye115-lens-113-15",
      "eye115-lens-113-17",
      "eye115-lens-114-12",
      "eye115-lens-114-211",
      "lowvision-moex-115-109-39"
    ],
    "玻璃體退化、飛蚊與出血": [
      "eye115-lens-106-325",
      "eye115-lens-107-117",
      "eye115-lens-107-346",
      "eye115-lens-108-212",
      "eye115-lens-108-229",
      "eye115-lens-109-16",
      "eye115-lens-109-230",
      "eye-fang-lens-2026-3",
      "lowvision-moex-115-109-41"
    ]
  }
};
  const sources = {
  "eye-quiz-blood-supply-2": "講義／課堂",
  "eye-quiz-blood-supply-8": "講義／課堂",
  "cornea-disease-q-4": "方醫師講義 12/14 p.87・重複考點",
  "cornea-disease-q-7": "方醫師講義 12/14 p.88・重複考點",
  "cornea-disease-q-1": "方醫師講義 12/14 p.87",
  "cornea-disease-q-2": "方醫師講義 12/14 p.87",
  "cornea-disease-q-6": "方醫師講義 12/14 p.88",
  "cornea-disease-q-8": "方醫師講義 12/14 p.88・重複考點",
  "cornea-disease-q-3": "方醫師講義 12/14 p.87・重複考點",
  "cornea-disease-q-5": "方醫師講義 12/14 p.88",
  "eye-quiz-blood-supply-29": "講義／課堂",
  "eye115-lens-107-13": "方醫師講義 11/9 p.71・國考",
  "eye115-aqueous-108-ts-309": "方醫師講義 11/9 p.71・國考",
  "eye115-lens-107-126": "方醫師講義 11/9 p.72・國考",
  "eye115-lens-108-111": "方醫師講義 11/9 p.72・國考",
  "eye-fang-lens-2026-1": "方醫師講義 11/9 p.73",
  "eye-fang-lens-2026-2": "方醫師講義 11/9 p.73",
  "eye115-lens-106-327": "方醫師講義 11/9 p.74・國考",
  "eye115-lens-107-311": "方醫師講義 11/9 p.74・國考",
  "eye115-lens-108-212": "方醫師講義 11/9 p.74・國考",
  "eye115-lens-108-16": "方醫師講義 11/9 p.74・國考",
  "eye-fang-lens-2026-3": "方醫師講義 11/9 p.75",
  "eye-zeng-retina-2026-1": "曾教授講義 視網膜 p.2、視網膜 p.61・重複考點：外叢層",
  "eye115-retina-106-129": "曾教授講義 視網膜 p.3、視網膜 p.64・重複考點：視神經盤",
  "eye115-retina-109-123": "曾教授講義 視網膜 p.4、視網膜 p.73・重複考點：感光細胞更新",
  "eye115-retina-107-14": "曾教授講義 視網膜 p.57",
  "s114-eye-ans-exam107-u10-q0051": "曾教授講義 視網膜 p.57",
  "s114-eye-ans-exam109-u10-q0126": "曾教授講義 視網膜 p.58",
  "s114-eye-ans-exam112-u10-q0203": "曾教授講義 視網膜 p.59",
  "s114-eye-ans-exam111-u11-q0183": "曾教授講義 視網膜 p.59・重複考點：桿錐細胞",
  "s114-eye-ans-exam111-u11-q0193": "曾教授講義 視網膜 p.60・重複考點：桿錐細胞",
  "s114-eye-ans-exam112-u10-q0198": "曾教授講義 視網膜 p.60",
  "eye-zeng-retina-2026-2": "曾教授講義 視網膜 p.61",
  "s114-eye-ans-exam107-u11-q0040": "曾教授講義 視網膜 p.62",
  "eye-zeng-retina-2026-3": "曾教授講義 視網膜 p.62",
  "eye-zeng-retina-2026-4": "曾教授講義 視網膜 p.63・重複考點：色素上皮",
  "s114-eye-ans-exam106-u11-q0028": "曾教授講義 視網膜 p.63・重複考點：桿錐細胞",
  "s114-eye-ans-exam106-u11-q0008": "曾教授講義 視網膜 p.64",
  "eye115-retina-106-326": "曾教授講義 視網膜 p.65",
  "eye115-retina-109-114": "曾教授講義 視網膜 p.65",
  "eye-zeng-retina-2026-5": "曾教授講義 視網膜 p.66・重複考點：視神經髓鞘",
  "eye-zeng-retina-2026-6": "曾教授講義 視網膜 p.66・重複考點：視神經髓鞘",
  "s114-eye-ans-exam109-u13-q0124": "曾教授講義 視網膜 p.67",
  "s114-eye-ans-exam109-u13-q0121": "曾教授講義 視網膜 p.67",
  "s114-eye-ans-exam109-u10-q0112": "曾教授講義 視網膜 p.68・重複考點：色素上皮",
  "s114-eye-ans-exam109-u14-q0113": "曾教授講義 視網膜 p.68",
  "s114-eye-ans-exam109-u11-q0117": "曾教授講義 視網膜 p.69",
  "s114-eye-ans-exam109-u11-q0118": "曾教授講義 視網膜 p.69・重複考點：桿錐細胞",
  "s114-eye-ans-exam110-u11-q0164": "曾教授講義 視網膜 p.70",
  "s114-eye-ans-exam110-u10-q0165": "曾教授講義 視網膜 p.70",
  "eye-zeng-retina-2026-7": "曾教授講義 視網膜 p.71・重複考點：色素上皮",
  "s114-eye-ans-exam110-u10-q0166": "曾教授講義 視網膜 p.71・重複考點：色素上皮",
  "eye115-retina-110-35": "曾教授講義 視網膜 p.72",
  "s114-eye-ans-exam109-u11-q0133": "曾教授講義 視網膜 p.72・重複考點：桿錐細胞",
  "s114-eye-ans-exam107-u10-q0052": "曾教授講義 視網膜 p.73・重複考點：色素上皮",
  "eye115-exam-ans-clinical-112-33": "曾教授講義 神經（一） p.24・重複考點：眼外肌支配",
  "eye115-disputed-28": "曾教授講義 神經（一） p.25、神經（一） p.34・重複考點：閉眼神經・答案疑義",
  "eye115-exam-ans-clinical-106-107": "曾教授講義 神經（一） p.26、神經（二） p.59・重複考點：眼外肌支配",
  "eye115-exam-ans-clinical-110-31": "曾教授講義 神經（一） p.27",
  "eyelab-s115b-orbit-exam-109-22": "曾教授講義 神經（一） p.28・重複考點：眶上裂",
  "eye-zeng-nerve-2026-1": "曾教授講義 神經（一） p.29・重複考點：總腱環",
  "eyelab-exam-muscle-106-13": "曾教授講義 神經（一） p.30",
  "eye-zeng-nerve-2026-2": "曾教授講義 神經（一） p.31",
  "eye-zeng-nerve-2026-3": "曾教授講義 神經（一） p.32・重複考點：總腱環",
  "eye-zeng-nerve-2026-4": "曾教授講義 神經（一） p.32・重複考點：眶上裂",
  "eye115-exam-ans-pathways-107-26": "曾教授講義 神經（一） p.33・重複考點：淚腺神經",
  "eye115-exam-ans-reflex-107-309": "曾教授講義 神經（一） p.35",
  "eye115-exam-ans-clinical-107-133": "曾教授講義 神經（一） p.35",
  "eye-zeng-nerve-2026-5": "曾教授講義 神經（一） p.36",
  "eye-zeng-nerve-2026-6": "曾教授講義 神經（一） p.37・重複考點：動眼神經麻痺",
  "eye115-exam-ans-clinical-110-30": "曾教授講義 神經（一） p.38・重複考點：眼外肌支配",
  "eye115-exam-cornea-supply-112-8": "曾教授講義 神經（一） p.39",
  "eye115-exam-ans-clinical-112-22": "曾教授講義 神經（一） p.40、神經（二） p.65・重複考點：眼外肌支配",
  "s114-eye-ans-exam112-u17-q0201": "曾教授講義 神經（一） p.41・重複考點：淚腺神經",
  "eye115-exam-ans-clinical-106-316": "曾教授講義 神經（二） p.59",
  "eye115-exam-ans-trigeminal-106-202": "曾教授講義 神經（二） p.59・重複考點：總腱環",
  "eyelab-exam-nerve-106-15": "曾教授講義 神經（二） p.59",
  "eye115-exam-ans-reflex-106-334": "曾教授講義 神經（二） p.59",
  "eye115-exam-ans-reflex-107-221": "曾教授講義 神經（二） p.59・重複考點：瞳孔光反射",
  "eye115-exam-ans-clinical-107-223": "曾教授講義 神經（二） p.59・重複考點：動眼神經麻痺・原頁僅列 A、B，沿用完整國考題",
  "eye115-exam-ans-reflex-107-321": "曾教授講義 神經（二） p.60",
  "s114-eye-ans-exam107-u16-q0046": "曾教授講義 神經（二） p.60・重複考點：瞳孔光反射",
  "eye115-exam-ans-clinical-107-135": "曾教授講義 神經（二） p.61",
  "eye115-exam-ans-pathways-108-219": "曾教授講義 神經（二） p.61",
  "eye115-exam-ans-trigeminal-108-222": "曾教授講義 神經（二） p.61",
  "eye115-exam-ans-pathways-108-22": "曾教授講義 神經（二） p.61",
  "eye115-disputed-31": "曾教授講義 神經（二） p.61・答案疑義",
  "eye115-exam-ans-pathways-108-32": "曾教授講義 神經（二） p.61",
  "s114-eye-ans-exam108-u14-q0085": "曾教授講義 神經（二） p.62",
  "eye115-exam-ans-basics-108-128": "曾教授講義 神經（二） p.62",
  "eye115-exam-ans-clinical-108-131": "曾教授講義 神經（二） p.62・重複考點：動眼神經麻痺",
  "eyelab-exam-muscle-109-214": "曾教授講義 神經（二） p.62",
  "eye115-exam-ans-pathways-109-223": "曾教授講義 神經（二） p.62",
  "eye115-exam-ans-pathways-109-218": "曾教授講義 神經（二） p.62",
  "eye115-exam-ans-basics-109-219": "曾教授講義 神經（二） p.62",
  "eye115-exam-ans-clinical-109-32": "曾教授講義 神經（二） p.63・重複考點：動眼神經麻痺",
  "eye115-exam-ans-clinical-109-33": "曾教授講義 神經（二） p.63・重複考點：動眼神經麻痺",
  "s114-eye-ans-exam109-u16-q0134": "曾教授講義 神經（二） p.63",
  "eyelab-exam-nerve-109-312": "曾教授講義 神經（二） p.63・重複考點：視神經髓鞘",
  "s114-eye-ans-exam109-u17-q0139": "曾教授講義 神經（二） p.63・重複考點：淚腺神經",
  "eye115-exam-ans-trigeminal-109-131": "曾教授講義 神經（二） p.64",
  "s114-eye-ans-exam109-u16-q0120": "曾教授講義 神經（二） p.64・重複考點：瞳孔光反射",
  "s114-eye-ans-exam109-u16-q0116": "曾教授講義 神經（二） p.64・重複考點：瞳孔光反射",
  "eye115-exam-ans-clinical-112-30": "曾教授講義 神經（二） p.66",
  "eye115-exam-ans-clinical-112-31": "曾教授講義 神經（二） p.66",
  "s114-eye-ans-exam111-u14-q0179": "曾教授講義 神經（二） p.67",
  "eye115-exam-cornea-supply-111-31": "曾教授講義 神經（二） p.67",
  "eye115-exam-ans-pathways-111-32": "曾教授講義 神經（二） p.67・重複考點：閉眼神經",
  "s114-eye-ans-exam111-u11-q0187": "曾教授講義 神經（二） p.68",
  "eye115-exam-ans-trigeminal-111-215": "曾教授講義 神經（二） p.68・重複考點：總腱環",
  "s114-eye-ans-exam111-u17-q0191": "曾教授講義 神經（二） p.68・重複考點：淚腺神經",
  "eye115-exam-ans-pathways-111-222": "曾教授講義 神經（二） p.69",
  "eye115-exam-ans-pathways-111-224": "曾教授講義 神經（二） p.69"
};
  const scopes = new Map();
  const key = (unit = '', topic = '') => 'eye-final/' + unit + '/' + topic;
  const all = [];
  for (const [unit, topics] of Object.entries(units)) {
    const ids = Object.values(topics).flat();
    all.push(...ids);
    scopes.set(key(unit), new Set(ids));
    for (const [topic, group] of Object.entries(topics)) scopes.set(key(unit, topic), new Set(group));
  }
  scopes.set(key(), new Set(all));
  const zeng = '曾教授講義題';
  scopes.set(key(zeng), new Set(all.filter(id => sources[id]?.startsWith('曾教授講義'))));
  const fang = '方醫師講義題';
  scopes.set(key(fang), new Set(all.filter(id => sources[id]?.startsWith('方醫師講義'))));
  // 保留舊遠征存檔的原範圍。
  scopes.set(key('神經支配與眼生理（二）', '角膜反射與傳入障礙'), new Set([
  "s114-eye-ans-exam109-u16-q0134",
  "eye115-exam-ans-pathways-114-222"
]));
  scopes.set(key('角膜症狀與疾病', '疼痛、糜爛與暴露'), new Set([
  "cornea-disease-q-3",
  "cornea-disease-q-5"
]));
  scopes.set(key('角膜症狀與疾病', '感染、浸潤與潰瘍'), new Set([
  "cornea-disease-q-2",
  "cornea-disease-q-6",
  "cornea-disease-q-8"
]));
  // 只供選題樹引用，不註冊成正式題本，也不改任何原題的 exam、科目或年份。
  const books = new Map();
  const bookOf = new Map();
  const questions = new Map(window.QB.questions.map(q => [q.id, q]));
  const exams = new Map(window.QB.exams.map(e => [e.id, e]));
  for (const [unit, topics] of Object.entries(units)) {
    for (const id of Object.values(topics).flat()) {
      const q = questions.get(id), source = sources[id] || '';
      if (!q) continue;
      const label = source.startsWith('曾教授講義') ? '曾教授講義' : source.startsWith('方醫師講義') ? '方醫師講義' : source ? '課堂／隨堂考' : '';
      const year = label ? null : q.year ?? exams.get(q.exam)?.year;
      const name = label || year + ' 年國考', code = 'eye-final-book/' + unit + '/' + name;
      if (!books.has(code)) books.set(code, { id: code, name, subj: 'eye_ans', year, path: [unit], years: year ? [year] : [], count: 0 });
      books.get(code).count++;
      bookOf.set(id, code);
    }
  }
  const shelves = [...books.values()].sort((a,b) => (a.year || 999) - (b.year || 999));
  const hasBooks = selected => selected?.some(id => books.has(id));
  const scope = exams => scopes.get(exams?.[0]);
  function mount(state, update) {
    const rows = ['#fsj', '#fy'].map(id => U.$(id).closest('.frow'));
    const box = U.h(`<section class="mb"><button class="px-btn gold" aria-expanded="false" id="eye-final">眼解剖生理學期末考</button><div class="mt" style="border-left:3px solid #ecc359;padding-left:10px" hidden></div></section>`);
    U.$('#bankFilters, #fsj').closest('.panel').querySelector('h2').after(box);
    const [toggle, menu] = box.children;
    let previous;
    function select(unit = '', topic = '') {
      state.exams = [key(unit, topic)];
      state.years = [];
      state.subjects = [...new Set([...scope(state.exams)].map(id => Store.EX[Store.Q[id].exam].subj))];
      const chip = (u, t, label) => `<button class="chip ${unit === u && topic === t ? 'on' : ''}" data-unit="${u}" data-topic="${t}">${label} · ${scopes.get(key(u,t)).size}</button>`;
      menu.innerHTML = `<div class="small-t gold-t mb">期末考 › 全部或講義題</div><div class="row" style="flex-wrap:wrap">${chip('', '', '全部單元')}${chip(fang, '', fang)}${chip(zeng, '', zeng)}</div><div class="small-t gold-t mt mb">期末考 › 五單元</div><div class="row" style="flex-wrap:wrap">${Object.keys(units).map(u => chip(u, '', u)).join('')}</div>` +
        (units[unit] ? `<div class="small-t gold-t mt">${unit} › 主題</div><div class="row mt" style="flex-wrap:wrap">${chip(unit, '', '全主題')}${Object.keys(units[unit]).map(t => chip(unit,t,t)).join('')}</div>` : '') +
        `<p class="small-t dim">${unit === zeng ? '三份講義去重後共 91 題。常重複考總腱環、眼外肌支配、視神經髓鞘與色素上皮。閉眼及下眼瞼感覺各有一題措辭有疑義，詳見解析。' : unit === fang ? '角膜 8 題、水晶體與玻璃體 11 題。重複考點為圓錐角膜、皰疹角膜炎。' : '收錄國考、講義與課堂題。'}再按期末考可返回一般篩選。</p>`;
      update();
    }
    menu.onclick = e => {
      const b = e.target.closest('[data-unit]');
      if (b) select(b.dataset.unit, b.dataset.topic);
    };
    toggle.onclick = () => {
      const opening = menu.hidden;
      menu.hidden = !opening;
      toggle.setAttribute('aria-expanded', String(opening));
      rows.forEach(row => row.style.display = opening ? 'none' : '');
      if (opening) {
        previous = { subjects: state.subjects, exams: state.exams, years: state.years };
        select();
      } else {
        Object.assign(state, previous);
        update();
      }
    };
  }
  return { mount, scope, sources, books, bookOf, shelves, hasBooks, unitNames: Object.keys(units) };
})();
