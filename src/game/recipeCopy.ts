import type { LangCode } from './i18n';
import type { RecipeId } from './recipes';

interface LocalizedRecipe {
  name: Record<LangCode, string>;
  note: Record<LangCode, string>;
}

const RECIPE_COPY: Record<RecipeId, LocalizedRecipe> = {
  masala_chai: {
    name: { en: 'Masala Chai', hi: 'मसाला चाय', es: 'Chai Masala', fr: 'Chai Masala', ar: 'شاي ماسالا' },
    note: {
      en: 'Simmered black tea with cardamom & cinnamon.',
      hi: 'इलायची और दालचीनी के साथ पकी कड़क चाय।',
      es: 'Té negro con cardamomo y canela.',
      fr: 'Thé noir infusé à la cardamome et cannelle.',
      ar: 'شاي أسود مطهو بالهيل والقرفة.',
    },
  },
  steamed_milk: {
    name: { en: 'Steamed Milk', hi: 'गर्म दूध', es: 'Leche vaporizada', fr: 'Lait chaud', ar: 'حليب ساخن' },
    note: {
      en: 'Velvety hot milk with a cloud of foam.',
      hi: 'मखमली झाग से सजा गर्म कैफ़े दूध।',
      es: 'Leche caliente con espuma cremosa.',
      fr: 'Lait velouté couronné de mousse.',
      ar: 'حليب مخملي تعلوه رغوة ناعمة.',
    },
  },
  caramel_latte: {
    name: { en: 'Caramel Latte', hi: 'कैरेमल लाते', es: 'Latte de caramelo', fr: 'Caramel Latte', ar: 'كراميل لاتيه' },
    note: {
      en: 'Espresso swirled with golden caramel drizzle.',
      hi: 'एस्प्रेसो और दूध पर सुनहरा कैरेमल।',
      es: 'Espresso suave con caramelo dorado.',
      fr: 'Espresso doux et filet de caramel doré.',
      ar: 'إسبريسو مع حليب وخطوط كراميل ذهبية.',
    },
  },
  mango_lassi: {
    name: { en: 'Mango Lassi', hi: 'आम लस्सी', es: 'Lassi de mango', fr: 'Lassi mangue', ar: 'لاسي المانجو' },
    note: {
      en: 'Alphonso mango blended with chilled yogurt.',
      hi: 'पके आम और ठंडी दही का गाढ़ा संगम।',
      es: 'Mango dulce con yogur bien frío.',
      fr: 'Mangue mûre mixée au yaourt frais.',
      ar: 'مانجو ناضج ممزوج بزبادي بارد.',
    },
  },
  iced_matcha: {
    name: { en: 'Iced Matcha', hi: 'आइस्ड माचा', es: 'Matcha helado', fr: 'Matcha glacé', ar: 'ماتشا مثلج' },
    note: {
      en: 'Emerald green matcha over crisp iced milk.',
      hi: 'ठंडे दूध पर तैरती हरी माचा चाय।',
      es: 'Matcha verde vibrante sobre leche fría.',
      fr: 'Matcha émeraude sur lait glacé.',
      ar: 'ماتشا زمردية فوق حليب بارد.',
    },
  },
  boba_milk_tea: {
    name: { en: 'Boba Milk Tea', hi: 'बोबा मिल्क टी', es: 'Té de boba', fr: 'Bubble Tea', ar: 'شاي البوبا' },
    note: {
      en: 'Creamy black tea loaded with chewy pearls.',
      hi: 'मीठी दूध चाय और मुलायम टैपिओका मोती।',
      es: 'Té cremoso con perlas dulces.',
      fr: 'Thé au lait et perles fondantes.',
      ar: 'شاي بالحليب مع حبات البوبا الطرية.',
    },
  },
  rose_lassi: {
    name: { en: 'Rose Lassi', hi: 'गुलाब लस्सी', es: 'Lassi de rosa', fr: 'Lassi rose', ar: 'لاسي الورد' },
    note: {
      en: 'Blushing rose nectar & crushed sweet petals.',
      hi: 'गुलाब की पंखुड़ियों की मीठी खुशबू।',
      es: 'Néctar floral de rosa y pétalos.',
      fr: 'Nectar de rose et pétales sucrés.',
      ar: 'رحيق الورد العطر وبتلات ناعمة.',
    },
  },
  kashmiri_kahwa: {
    name: { en: 'Kashmiri Kahwa', hi: 'कश्मीरी कहवा', es: 'Kahwa de Cachemira', fr: 'Kahwa du Cachemire', ar: 'كهوة كشميرية' },
    note: {
      en: 'Golden saffron green tea with almonds.',
      hi: 'केसर और बादाम से महकता सुनहरा कहवा।',
      es: 'Té verde dorado con azafrán y almendras.',
      fr: 'Thé vert doré au safran et amandes.',
      ar: 'شاي أخضر ذهبي بالزعفران واللوز.',
    },
  },
  vietnamese_iced_coffee: {
    name: { en: 'Vietnamese Iced Coffee', hi: 'वियतनामी आइस्ड कॉफ़ी', es: 'Café helado vietnamita', fr: 'Café glacé vietnamien', ar: 'قهوة فيتنامية مثلجة' },
    note: {
      en: 'Bold dark roast over sweet condensed milk.',
      hi: 'कंडेंस्ड मिल्क पर गाढ़ी ठंडी कॉफ़ी।',
      es: 'Café intenso sobre leche condensada.',
      fr: 'Café corsé sur lait concentré sucré.',
      ar: 'قهوة قوية فوق حليب مكثف محلى.',
    },
  },
  berry_fizz: {
    name: { en: 'Berry Fizz', hi: 'बेरी फ़िज़', es: 'Fizz de bayas', fr: 'Fizz aux baies', ar: 'توت فوار' },
    note: {
      en: 'Ruby wild berries with sparkling soda.',
      hi: 'ताज़ी बेरी और चुलबुले ठंडे सोडा।',
      es: 'Bayas rojas con burbujas frescas.',
      fr: 'Fruits rouges et fines bulles.',
      ar: 'توت أحمر طازج وفقاعات منعشة.',
    },
  },
  saffron_badam_milk: {
    name: { en: 'Saffron Badam Milk', hi: 'केसर बादाम दूध', es: 'Leche de almendra y azafrán', fr: 'Lait amande safrané', ar: 'حليب اللوز بالزعفران' },
    note: {
      en: 'Rich almond milk glowing with red saffron.',
      hi: 'केसर और पिसे बादाम वाला शाही दूध।',
      es: 'Leche de almendras con azafrán.',
      fr: 'Lait d’amande parfumé au safran.',
      ar: 'حليب اللوز الغني بخيوط الزعفران.',
    },
  },
  espresso_tonic: {
    name: { en: 'Espresso Tonic', hi: 'एस्प्रेसो टॉनिक', es: 'Espresso tónico', fr: 'Espresso Tonic', ar: 'إسبريسو تونيك' },
    note: {
      en: 'Layered shot over bright citrus tonic.',
      hi: 'नींबू टॉनिक के ऊपर ठंडा एस्प्रेसो।',
      es: 'Espresso sobre tónica cítrica.',
      fr: 'Espresso sur tonic aux agrumes.',
      ar: 'إسبريسو فوق تونيك الحمضيات البارد.',
    },
  },
  taro_milk_tea: {
    name: { en: 'Taro Milk Tea', hi: 'टैरो मिल्क टी', es: 'Té de taro', fr: 'Lait au taro', ar: 'شاي التارو بالحليب' },
    note: {
      en: 'Silky lavender taro with dark boba.',
      hi: 'बैंगनी टैरो मिल्क और बोबा मोती।',
      es: 'Taro suave color lavanda con perlas.',
      fr: 'Boisson lavande douce aux perles.',
      ar: 'مشروب لافندر ناعم مع حبات البوبا.',
    },
  },
  thai_iced_tea: {
    name: { en: 'Thai Iced Tea', hi: 'थाई आइस्ड टी', es: 'Té helado tailandés', fr: 'Thé glacé thaï', ar: 'شاي تايلاندي مثلج' },
    note: {
      en: 'Spiced amber tea topped with cold cream.',
      hi: 'स्टार अनीज़ और क्रीम वाली थाई चाय।',
      es: 'Té especiado con crema fría.',
      fr: 'Thé épicé nappé de crème fraîche.',
      ar: 'شاي متبّل تعلوه كريمة باردة.',
    },
  },
  peach_iced_tea: {
    name: { en: 'Peach Iced Tea', hi: 'पीच आइस्ड टी', es: 'Té frío de durazno', fr: 'Thé glacé pêche', ar: 'شاي الخوخ المثلج' },
    note: {
      en: 'Sunlit peach nectar with golden citrus.',
      hi: 'मीठे आड़ू और नींबू वाली ठंडी चाय।',
      es: 'Néctar de durazno con cítricos.',
      fr: 'Nectar de pêche et rondelle d’agrume.',
      ar: 'رحيق الخوخ مع شريحة حمضيات.',
    },
  },
  dalgona_coffee: {
    name: { en: 'Dalgona Coffee', hi: 'डालगोना कॉफ़ी', es: 'Café Dalgona', fr: 'Café Dalgona', ar: 'قهوة دالغونا' },
    note: {
      en: 'Whipped coffee cloud floated on cold milk.',
      hi: 'ठंडे दूध पर फेंटे हुए कॉफ़ी झाग।',
      es: 'Espuma batida sobre leche fría.',
      fr: 'Nuage de café fouetté sur lait frais.',
      ar: 'رغوة قهوة مخفوقة فوق حليب بارد.',
    },
  },
  cardamom_coffee: {
    name: { en: 'Cardamom Coffee', hi: 'इलायची कॉफ़ी', es: 'Café al cardamomo', fr: 'Café cardamome', ar: 'قهوة بالهيل' },
    note: {
      en: 'Dark roast infused with green cardamom.',
      hi: 'हरी इलायची से महकती भुनी कॉफ़ी।',
      es: 'Café tostado con cardamomo verde.',
      fr: 'Café torréfié à la cardamome verte.',
      ar: 'قهوة محمصة بالهيل الأخضر الطازج.',
    },
  },
  turkish_coffee: {
    name: { en: 'Turkish Coffee', hi: 'तुर्की कॉफ़ी', es: 'Café turco', fr: 'Café turc', ar: 'قهوة تركية' },
    note: {
      en: 'Slow-brewed velvet roast in copper style.',
      hi: 'धीमी आँच पर बनी गाढ़ी पारंपरिक कॉफ़ी।',
      es: 'Café intenso de cocción lenta.',
      fr: 'Café corsé infusé lentement.',
      ar: 'قهوة غنية محضّرة على نار هادئة.',
    },
  },
  honey_golden_milk: {
    name: { en: 'Honey Golden Milk', hi: 'हनी गोल्डन मिल्क', es: 'Leche dorada con miel', fr: 'Lait doré au miel', ar: 'الحليب الذهبي بالعسل' },
    note: {
      en: 'Warm turmeric milk sweetened with honey.',
      hi: 'हल्दी और शुद्ध शहद वाला सुनहरा दूध।',
      es: 'Cúrcuma cálida con miel natural.',
      fr: 'Lait au curcuma et miel des champs.',
      ar: 'حليب بالكركم محلى بالعسل الطبيعي.',
    },
  },
  horchata: {
    name: { en: 'Horchata', hi: 'होर्चाटा', es: 'Horchata', fr: 'Horchata', ar: 'أورتشاتا' },
    note: {
      en: 'Chilled cinnamon rice milk from Mexico.',
      hi: 'दालचीनी और चावल का ठंडा मीठा दूध।',
      es: 'Leche fría de arroz con canela.',
      fr: 'Lait de riz glacé à la cannelle.',
      ar: 'حليب أرز بارد بنكهة القرفة.',
    },
  },
  royal_saffron_chai: {
    name: { en: 'Royal Saffron Chai', hi: 'रॉयल केसर चाय', es: 'Chai real de azafrán', fr: 'Chai royal safrané', ar: 'شاي الزعفران الملكي' },
    note: {
      en: 'Leo’s signature tea with crimson saffron.',
      hi: 'लियो की खास केसर और मसाला चाय।',
      es: 'La joya de Leo con azafrán rojo.',
      fr: 'La création signature au safran.',
      ar: 'خلطة ليو الملكية بخيوط الزعفران.',
    },
  },
  lavender_latte: {
    name: { en: 'Lavender Latte', hi: 'लैवेंडर लाते', es: 'Latte de lavanda', fr: 'Latte lavande', ar: 'لاتيه اللافندر' },
    note: {
      en: 'Calming floral milk with gentle espresso.',
      hi: 'सुकून भरी लैवेंडर खुशबू वाली लाते।',
      es: 'Leche floral suave con espresso.',
      fr: 'Lait floral doux et espresso léger.',
      ar: 'حليب زهري هادئ مع إسبريسو لطيف.',
    },
  },
  hibiscus_cooler: {
    name: { en: 'Hibiscus Cooler', hi: 'हिबिस्कस कूलर', es: 'Agua de jamaica', fr: 'Infusion hibiscus', ar: 'كركديه بارد' },
    note: {
      en: 'Ruby tart flower tea poured over ice.',
      hi: 'गुड़हल के फूलों का ठंडा ताज़ा शरबत।',
      es: 'Flor de jamaica bien fría y ácida.',
      fr: 'Infusion rubis d’hibiscus glacée.',
      ar: 'شاي كركديه ياقوتي بارد ومنعش.',
    },
  },
  yuzu_lemonade: {
    name: { en: 'Yuzu Lemonade', hi: 'युज़ू लेमनेड', es: 'Limonada de yuzu', fr: 'Limonade yuzu', ar: 'ليموناضة اليوزو' },
    note: {
      en: 'Bright Japanese citrus sparkling cooler.',
      hi: 'जापानी नींबू की ताज़ा चमकदार मिठास।',
      es: 'Cítrico japonés brillante y fresco.',
      fr: 'Agrume japonais pétillant et frais.',
      ar: 'حمضيات يابانية مشرقة ومنعشة.',
    },
  },
  hojicha_latte: {
    name: { en: 'Hojicha Latte', hi: 'होज़ीचा लाते', es: 'Latte de hojicha', fr: 'Hojicha Latte', ar: 'هوجيتشا لاتيه' },
    note: {
      en: 'Toasted nutty green tea with steamed milk.',
      hi: 'भुनी हरी चाय और मखमली दूध।',
      es: 'Té verde tostado con leche suave.',
      fr: 'Thé vert grillé et lait mousseux.',
      ar: 'شاي أخضر محمص مع حليب دافئ.',
    },
  },
  moroccan_mint_tea: {
    name: { en: 'Moroccan Mint Tea', hi: 'मोरक्कन मिंट टी', es: 'Té de menta marroquí', fr: 'Thé à la menthe', ar: 'شاي بالنعناع المغربي' },
    note: {
      en: 'Fresh garden mint steeped with green tea.',
      hi: 'ताज़े पुदीने से सजी सुगंधित हरी चाय।',
      es: 'Menta fresca con té verde aromático.',
      fr: 'Menthe fraîche infusée au thé vert.',
      ar: 'نعناع طازج منقوع في الشاي الأخضر.',
    },
  },
  cortado: {
    name: { en: 'Cortado', hi: 'कोर्टाडो', es: 'Cortado', fr: 'Cortado', ar: 'كورتادو' },
    note: {
      en: 'Equal parts bold espresso & silky milk.',
      hi: 'एस्प्रेसो और गर्म दूध का सटीक संतुलन।',
      es: 'Mitad espresso intenso, mitad leche.',
      fr: 'Égalité parfaite espresso et lait.',
      ar: 'توازن مثالي بين الإسبريسو والحليب.',
    },
  },
  flat_white: {
    name: { en: 'Flat White', hi: 'फ्लैट वाइट', es: 'Flat White', fr: 'Flat White', ar: 'فلات وايت' },
    note: {
      en: 'Glossy microfoam poured over double shot.',
      hi: 'डबल शॉट पर चमकदार बारीक झाग।',
      es: 'Microespuma sedosa sobre doble espresso.',
      fr: 'Micro-mousse lisse sur double espresso.',
      ar: 'رغوة حريرية فوق جرعة إسبريسو مزدوجة.',
    },
  },
  cold_brew: {
    name: { en: 'Cold Brew', hi: 'कोल्ड ब्रू', es: 'Cold Brew', fr: 'Cold Brew', ar: 'كولد برو' },
    note: {
      en: '18-hour slow-steeped smooth iced coffee.',
      hi: '18 घंटे धीमे तैयार हुई कोमल ठंडी कॉफ़ी।',
      es: 'Café frío macerado 18 horas.',
      fr: 'Café infusé à froid pendant 18 heures.',
      ar: 'قهوة باردة منقوعة ببطء لمدة 18 ساعة.',
    },
  },
  affogato: {
    name: { en: 'Affogato', hi: 'अफ़ोगाटो', es: 'Affogato', fr: 'Affogato', ar: 'أفوجاتو' },
    note: {
      en: 'Vanilla gelato drowned in hot espresso.',
      hi: 'वनीला आइसक्रीम पर गर्म एस्प्रेसो की धार।',
      es: 'Helado de vainilla con espresso caliente.',
      fr: 'Glace vanille noyée d’espresso chaud.',
      ar: 'آيس كريم فانيليا مع إسبريسو ساخن.',
    },
  },
  chai_frappe: {
    name: { en: 'Chai Frappe', hi: 'चाय फ्रैपे', es: 'Frappé de chai', fr: 'Chai Frappé', ar: 'فرابيه الشاي' },
    note: {
      en: 'Icy blended spiced chai with whipped cream.',
      hi: 'बर्फ़ और क्रीम से सजा ठंडा मसाला चाय।',
      es: 'Chai especiado batido con hielo.',
      fr: 'Chai épicé glacé et fouetté.',
      ar: 'شاي متبل مثلج ومخفوق بالكريمة.',
    },
  },
  lychee_rose_tea: {
    name: { en: 'Lychee Rose Tea', hi: 'लीची रोज़ टी', es: 'Té de lichi y rosa', fr: 'Thé litchi rose', ar: 'شاي الليتشي والورد' },
    note: {
      en: 'Sweet orchard lychee kissed with rose.',
      hi: 'मीठी लीची और गुलाब का नाज़ुक संगम।',
      es: 'Lichi dulce con aroma de rosa.',
      fr: 'Litchi sucré parfumé à la rose.',
      ar: 'ليتشي حلو مع لمسة ورد ناعمة.',
    },
  },
  passionfruit_tea: {
    name: { en: 'Passionfruit Tea', hi: 'पैशनफ्रूट टी', es: 'Té de maracuyá', fr: 'Thé fruit de la passion', ar: 'شاي فاكهة الباشن' },
    note: {
      en: 'Tangy tropical gold tea over crushed ice.',
      hi: 'खट्टे-मीठे पैशनफ्रूट का ताज़ा स्वाद।',
      es: 'Maracuyá tropical dorado con hielo.',
      fr: 'Passion tropicale dorée sur glace.',
      ar: 'شاي استوائي منعش فوق الثلج.',
    },
  },
  cucumber_mint_fizz: {
    name: { en: 'Cucumber Mint Fizz', hi: 'खीरा पुदीना फ़िज़', es: 'Fizz de pepino y menta', fr: 'Fizz concombre menthe', ar: 'فوار الخيار والنعناع' },
    note: {
      en: 'Spa-fresh cucumber sparkled with mint.',
      hi: 'ताज़े खीरे और पुदीने की ठंडक।',
      es: 'Pepino refrescante con toque de menta.',
      fr: 'Concombre frais et menthe pétillante.',
      ar: 'خيار منعش مع نعناع فوار.',
    },
  },
  butterfly_pea_tea: {
    name: { en: 'Butterfly Pea Tea', hi: 'अपराजिता टी', es: 'Té azul mágico', fr: 'Thé bleu papillon', ar: 'شاي الفراشة الأزرق' },
    note: {
      en: 'Color-shifting indigo blossom elixir.',
      hi: 'रंग बदलने वाली नीली फूलों की चाय।',
      es: 'Elixir floral azul que cambia de color.',
      fr: 'Élixir bleu changeant de couleur.',
      ar: 'شاي أزرق ساحر يتغير لونه.',
    },
  },
  strawberry_matcha: {
    name: { en: 'Strawberry Matcha', hi: 'स्ट्रॉबेरी माचा', es: 'Matcha de fresa', fr: 'Matcha fraise', ar: 'ماتشا الفراولة' },
    note: {
      en: 'Triple-layer berry, cream & green tea.',
      hi: 'स्ट्रॉबेरी, दूध और माचा की तीन परतें।',
      es: 'Tres capas de fresa, leche y matcha.',
      fr: 'Trois couches fraise, lait et matcha.',
      ar: 'ثلاث طبقات من الفراولة والحليب والماتشا.',
    },
  },
  black_sesame_latte: {
    name: { en: 'Black Sesame Latte', hi: 'ब्लैक सेसमी लाते', es: 'Latte de sésamo negro', fr: 'Latte sésame noir', ar: 'لاتيه السمسم الأسود' },
    note: {
      en: 'Roasted nutty velvet slate latte.',
      hi: 'भुने काले तिल की मखमली लाते।',
      es: 'Latte suave de sésamo tostado.',
      fr: 'Latte velouté au sésame noir grillé.',
      ar: 'لاتيه مخملي بالسمسم الأسود المحمص.',
    },
  },
  osmanthus_oolong: {
    name: { en: 'Osmanthus Oolong', hi: 'ओस्मैंथस ऊलॉन्ग', es: 'Oolong de osmanto', fr: 'Oolong osmanthus', ar: 'أولونغ الأوسمانثوس' },
    note: {
      en: 'Golden honeyed apricot flower oolong.',
      hi: 'सुनहरे फूलों की खुशबू वाली ऊलॉन्ग चाय।',
      es: 'Oolong dorado con flor de osmanto.',
      fr: 'Oolong doré aux fleurs d’osmanthus.',
      ar: 'شاي أولونغ ذهبي بنكهة الزهور.',
    },
  },
  jasmine_milk_tea: {
    name: { en: 'Jasmine Milk Tea', hi: 'जैस्मिन मिल्क टी', es: 'Té de jazmín con leche', fr: 'Thé jasmin au lait', ar: 'شاي الياسمين بالحليب' },
    note: {
      en: 'Fragrant jasmine blossoms & silky milk.',
      hi: 'चमेली के फूलों और दूध की मीठी चाय।',
      es: 'Flores de jazmín y leche sedosa.',
      fr: 'Fleurs de jasmin et lait soyeux.',
      ar: 'أزهار الياسمين العطرة مع حليب ناعم.',
    },
  },
  ginger_lemon_tea: {
    name: { en: 'Ginger Lemon Tea', hi: 'अदरक नींबू चाय', es: 'Té de jengibre y limón', fr: 'Thé gingembre citron', ar: 'شاي الزنجبيل والليمون' },
    note: {
      en: 'Zesty comforting ginger & bright lemon.',
      hi: 'ताज़ी अदरक और नींबू वाली गर्म चाय।',
      es: 'Jengibre cálido con limón vibrante.',
      fr: 'Gingembre vivifiant et citron frais.',
      ar: 'زنجبيل دافئ مع ليمون مشرق.',
    },
  },
  tulsi_honey_tea: {
    name: { en: 'Tulsi Honey Tea', hi: 'तुलसी हनी टी', es: 'Té de tulsi y miel', fr: 'Thé tulsi miel', ar: 'شاي التولسي بالعسل' },
    note: {
      en: 'Sacred green basil steeped with honey.',
      hi: 'पवित्र तुलसी और शहद का आरामदायक स्वाद।',
      es: 'Albahaca sagrada con miel pura.',
      fr: 'Basilic sacré infusé au miel.',
      ar: 'ريحان مقدس منقوع بالعسل النقي.',
    },
  },
  kesar_pista_lassi: {
    name: { en: 'Kesar Pista Lassi', hi: 'केसर पिस्ता लस्सी', es: 'Lassi de pistacho', fr: 'Lassi pistache safran', ar: 'لاسي الفستق والزعفران' },
    note: {
      en: 'Emerald pistachio swirled with gold saffron.',
      hi: 'हरा पिस्ता और केसर वाली शाही लस्सी।',
      es: 'Pistacho cremoso con azafrán dorado.',
      fr: 'Pistache crémeuse au safran doré.',
      ar: 'فستق كريمي ممزوج بالزعفران الذهبي.',
    },
  },
  filter_kaapi: {
    name: { en: 'Filter Kaapi', hi: 'फ़िल्टर कापी', es: 'Filter Kaapi', fr: 'Filter Kaapi', ar: 'فلتر كابي' },
    note: {
      en: 'South Indian frothy brass-tumbler roast.',
      hi: 'दक्षिण भारतीय झागदार सुगंधित कॉफ़ी।',
      es: 'Café espumoso clásico del sur de India.',
      fr: 'Café mousseux du sud de l’Inde.',
      ar: 'قهوة هندية جنوبية برغوة غنية.',
    },
  },
  cortadito: {
    name: { en: 'Cortadito', hi: 'कोर्टाडिटो', es: 'Cortadito', fr: 'Cortadito', ar: 'كورتاديتو' },
    note: {
      en: 'Sweet Cuban espresso topped with warm milk.',
      hi: 'क्यूबाई मीठे एस्प्रेसो पर गर्म दूध।',
      es: 'Espresso cubano dulce con leche.',
      fr: 'Espresso cubain sucré au lait chaud.',
      ar: 'إسبريسو كوبي حلو مع حليب دافئ.',
    },
  },
  spanish_latte: {
    name: { en: 'Spanish Latte', hi: 'स्पैनिश लाते', es: 'Latte español', fr: 'Latte espagnol', ar: 'سبانش لاتيه' },
    note: {
      en: 'Chilled espresso kissed with condensed milk.',
      hi: 'मीठे दूध और ठंडे एस्प्रेसो का संगम।',
      es: 'Espresso helado con leche condensada.',
      fr: 'Espresso glacé au lait condensé.',
      ar: 'إسبريسو مثلج بالحليب المكثف.',
    },
  },
  matcha_lemonade: {
    name: { en: 'Matcha Lemonade', hi: 'माचा लेमनेड', es: 'Limonada de matcha', fr: 'Limonade matcha', ar: 'ليموناضة الماتشا' },
    note: {
      en: 'Vibrant green tea poured over sunny lemon.',
      hi: 'चटख नींबू और माचा की दोहरी परतें।',
      es: 'Té verde sobre limonada brillante.',
      fr: 'Thé vert vif sur limonade citron.',
      ar: 'شاي ماتشا فوق ليموناضة مشرقة.',
    },
  },
  pink_guava_juice: {
    name: { en: 'Pink Guava Juice', hi: 'गुलाबी अमरूद जूस', es: 'Jugo de guayaba rosa', fr: 'Jus goyave rose', ar: 'عصير الجوافة الوردية' },
    note: {
      en: 'Sweet blushing guava nectar over ice.',
      hi: 'मीठे गुलाबी अमरूद का ठंडा ताज़ा रस।',
      es: 'Néctar dulce de guayaba rosada.',
      fr: 'Nectar doux de goyave rosée.',
      ar: 'رحيق الجوافة الوردية الحلو والمثلج.',
    },
  },
  watermelon_basil: {
    name: { en: 'Watermelon Basil', hi: 'तरबूज़ बेसिल कूलर', es: 'Sandía y albahaca', fr: 'Pastèque basilic', ar: 'بطيخ بالريحان' },
    note: {
      en: 'Crisp summer melon muddled with basil.',
      hi: 'मीठे तरबूज़ और ताज़ी तुलसी की ठंडक।',
      es: 'Sandía fresca con hojas de albahaca.',
      fr: 'Pastèque juteuse au basilic frais.',
      ar: 'بطيخ صيفي منعش مع أوراق الريحان.',
    },
  },
  almond_mocha: {
    name: { en: 'Almond Mocha', hi: 'बादाम मोका', es: 'Mocha de almendra', fr: 'Moka amande', ar: 'موكا اللوز' },
    note: {
      en: 'Dark cocoa espresso & toasted almond.',
      hi: 'डार्क चॉकलेट, कॉफ़ी और बादाम की जोड़ी।',
      es: 'Cacao oscuro, espresso y almendra.',
      fr: 'Cacao noir, espresso et amande grillée.',
      ar: 'كاكاو داكن مع إسبريسو ولوز محمص.',
    },
  },
  coconut_cold_brew: {
    name: { en: 'Coconut Cold Brew', hi: 'कोकोनट कोल्ड ब्रू', es: 'Cold brew de coco', fr: 'Cold brew coco', ar: 'كولد برو جوز الهند' },
    note: {
      en: 'Creamy coconut milk beneath slow brew.',
      hi: 'नारियल दूध और ठंडी कॉफ़ी का मेल।',
      es: 'Leche de coco bajo café frío.',
      fr: 'Lait de coco sous café infusé à froid.',
      ar: 'حليب جوز الهند تحت القهوة الباردة.',
    },
  },
  maple_cinnamon_latte: {
    name: { en: 'Maple Cinnamon Latte', hi: 'मेपल सिनेमन लाते', es: 'Latte de arce y canela', fr: 'Latte érable cannelle', ar: 'لاتيه القيقب والقرفة' },
    note: {
      en: 'Autumn maple syrup & warm spice foam.',
      hi: 'मेपल सिरप और दालचीनी झाग वाली लाते।',
      es: 'Sirope de arce con canela cálida.',
      fr: 'Sirop d’érable et mousse épicée.',
      ar: 'شراب القيقب مع رغوة القرفة الدافئة.',
    },
  },
  spiced_apple_cider: {
    name: { en: 'Spiced Apple Cider', hi: 'मसाला एप्पल साइडर', es: 'Sidra especiada', fr: 'Cidre chaud épicé', ar: 'سايدر التفاح المتبل' },
    note: {
      en: 'Mulled orchard apple with star anise.',
      hi: 'स्टार अनीज़ के साथ गर्म सेब का रस।',
      es: 'Manzana caliente con anís estrellado.',
      fr: 'Pomme chaude aux épices d’hiver.',
      ar: 'تفاح دافئ متبل باليانسون النجمي.',
    },
  },
  salted_caramel_macchiato: {
    name: { en: 'Salted Caramel Macchiato', hi: 'सॉल्टेड कैरेमल मैकियाटो', es: 'Macchiato caramelo salado', fr: 'Macchiato caramel salé', ar: 'ماكياتو الكراميل المملح' },
    note: {
      en: 'Marked espresso with sea-salt caramel.',
      hi: 'नमकीन कैरेमल और एस्प्रेसो की परतें।',
      es: 'Espresso con caramelo y toque de sal.',
      fr: 'Espresso au caramel beurre salé.',
      ar: 'إسبريسو مع كراميل مملح فاخر.',
    },
  },
  velvet_hot_cocoa: {
    name: { en: 'Velvet Hot Cocoa', hi: 'वेलवेट हॉट कोको', es: 'Chocolate caliente', fr: 'Chocolat chaud velours', ar: 'كاكاو ساخن مخملي' },
    note: {
      en: 'Grand finale dark cocoa dusted with gold.',
      hi: 'गहरी चॉकलेट और सुनहरी चमक वाला कप।',
      es: 'Cacao oscuro sedoso con brillo dorado.',
      fr: 'Cacao noir velouté poudré d’or.',
      ar: 'كاكاو داكن فاخر مرشوش بالذهب.',
    },
  },
};

export function getRecipeCopy(id: RecipeId, lang: LangCode): { name: string; note: string } {
  const entry = RECIPE_COPY[id];
  return {
    name: entry.name[lang] ?? entry.name.en,
    note: entry.note[lang] ?? entry.note.en,
  };
}
