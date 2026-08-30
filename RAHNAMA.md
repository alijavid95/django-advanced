# راهنمای فارسی — سایت سه‌بعدی PULP

این فایل برای توئه که جنگو بلدی ولی با React و three.js کار نکردی. هدفش این نیست
که React یادت بده، هدفش اینه که بتونی این پروژه رو **اجرا کنی، تغییرش بدی، و به
بک‌اند خودت وصلش کنی**.

---

## ۱. چرا این معماری انتخاب شد

فرانت (React) و بک‌اند (جنگو) دو تا پروژهٔ جدا هستن:

```
django-advanced/
├── frontend/     ← این چیزیه که ساخته شده (React + three.js)
└── (بک‌اند جنگوی تو)
```

جنگو فقط **JSON** می‌ده، فرانت اون JSON رو می‌گیره و صفحه رو می‌سازه.

چرا داخل تمپلیت جنگو نذاشتیم؟ چون کاری که تو می‌خوای — کاربر یه ماده انتخاب کنه،
لایه‌اش تو لیوان اضافه بشه، درصدها و قیمت و کالری همون لحظه عوض بشن — یعنی یک UI
که **حالت** (state) داره. تو تمپلیت جنگو باید این هماهنگی رو با jQuery دستی
بنویسی و هر جا یادت بره آپدیت کنی، لیوان و لیست با هم فرق می‌کنن. تو React، حالت
یک جا نگه داشته می‌شه و همه‌چیز خودکار باهاش هماهنگ می‌مونه.

**سرعت اجرا فرقی نمی‌کنه**: رندر سه‌بعدی در هر دو حالت همون three.js روی کارت
گرافیکه. React فقط جلوی رندر سه‌بعدی نیست، کنارشه.

---

## ۲. اجرا کردن

```bash
cd frontend
npm install      # فقط بار اول
npm run dev      # باز کن: http://localhost:5173
```

همین. **بدون جنگو هم کار می‌کنه** — اگه API در دسترس نباشه، از منوی نمونهٔ داخل
`src/data/mock.js` استفاده می‌کنه و بالای صفحه می‌نویسه «sample menu». وقتی جنگو
رو روی پورت ۸۰۰۰ بالا بیاری، خودکار وصل می‌شه و می‌نویسه «live menu».

نکتهٔ مهم: در حالت dev، هر درخواستی که به `/api/...` بره، Vite خودش می‌فرستدش به
`http://127.0.0.1:8000`. پس **CORS نمی‌خوای**. تنظیمش تو `vite.config.js` هست.

برای نسخهٔ نهایی:

```bash
npm run build    # خروجی داخل frontend/dist/
```

---

## ۳. React در پنج دقیقه (فقط همون‌قدر که لازمه)

**کامپوننت** = یک تابع که HTML برمی‌گردونه. مثل یک `include` تمپلیت جنگو، ولی
منطق هم داره:

```jsx
function Hello({ name }) {          // name همون «متغیر ورودی» ئه (بهش می‌گن prop)
  return <h1>سلام {name}</h1>
}
```

**حالت (state)** = داده‌ای که وقتی عوض بشه، صفحه خودکار دوباره کشیده می‌شه. تو
این پروژه همهٔ حالت مهم یک جاست: `src/store.js`. مثلاً:

```js
recipe: [ { id: 1, parts: 4 }, { id: 10, parts: 3 } ]
```

یعنی «۴ سهم پرتقال، ۳ سهم انبه». هر کامپوننتی که این رو بخونه، به‌محض تغییرش
خودش دوباره رندر می‌شه — هم لیست کنار صفحه، هم لیوان سه‌بعدی، هم قیمت.

**خواندن حالت** این شکلیه:

```jsx
const recipe = useStore((s) => s.recipe)   // بخون
const toggle = useStore((s) => s.toggle)   // تابعی که تغییرش می‌ده
```

**`useRef`** = یک جعبه برای نگه داشتن چیزی که تغییرش **نباید** باعث رندر دوباره
بشه (مثل موقعیت دوربین که ۶۰ بار در ثانیه عوض می‌شه).

**`useFrame`** = «این کد رو هر فریم اجرا کن». همهٔ انیمیشن‌های سه‌بعدی اینجان.

---

## ۴. فایل‌ها چی‌کار می‌کنن

```
frontend/src/
├── store.js            ← نسخهٔ نوشیدنی. مغز برنامه.
├── scrollState.js      ← موقعیت اسکرول (بیرون از React نگه داشته شده)
├── api/client.js       ← تنها جایی که با جنگو حرف می‌زنه
├── data/mock.js        ← منوی نمونه (شکلش = قرارداد API)
├── three/
│   ├── cupProfile.js   ← شکل لیوان به‌صورت ریاضی
│   ├── Cup.jsx         ← شیشه، لایه‌های مایع، حباب‌ها، نی
│   └── Scene.jsx       ← بوم، نور، دوربین، برچسب درصدها
└── ui/                 ← بخش‌های معمولی صفحه (HTML)
    ├── Nav / Hero / Story / Menu / Footer
    └── Builder.jsx     ← پنل انتخاب مواد
```

### دو ایده‌ای که کل بخش سه‌بعدی رو می‌سازن

**۱) لیوان یک «چرخ سفالگری» ئه.** هیچ فایل مدلی دانلود نمی‌شه. تو
`cupProfile.js` فقط **نیم‌رخ** لیوان رو به‌صورت یک سری نقطه تعریف کردیم، و
three.js اون رو دور محور Y می‌چرخونه تا لیوان دربیاد — دقیقاً مثل چرخ سفالگری.
حجمش چند کیلوبایته به جای چند مگابایت، و برای عوض کردن شکل لیوان فقط عددهای این
فایل رو تغییر می‌دی:

```js
export const CUP = {
  height: 2.35,    // ارتفاع
  rBottom: 0.56,   // شعاع کف
  rTop: 0.86,      // شعاع دهانه
  wall: 0.038,     // ضخامت جداره
}
```

**۲) لایه‌های مایع «بریده» می‌شن، نه «ساخته».** یک ستون مایع کامل ساخته می‌شه و
هر ماده فقط سهم خودش از اون ستون رو نشون می‌ده — با دو تا صفحهٔ برش افقی
(clipping plane). پس وقتی کاربر یک ماده اضافه می‌کنه، هیچ هندسه‌ای از نو ساخته
نمی‌شه؛ فقط دو تا عدد نرم‌نرم جابه‌جا می‌شن. برای همین حتی روی موبایل هم روون
می‌مونه.

یک نتیجهٔ مهم این تصمیم: **لیوان هیچ‌وقت جابه‌جا نمی‌شه**، فقط دور خودش
می‌چرخه. چون صفحه‌های برش در مختصات جهانی‌ان و اگه لیوان بالا و پایین بره، مایع
از جای اشتباه بریده می‌شه. پس به جای حرکت دادن لیوان، **دوربین** حرکت می‌کنه.
موقعیت دوربین برای هر بخش صفحه توی `Scene.jsx` تعریف شده:

```js
const SHOTS = [
  { pos: [-1.55, 1.45, 8.2], target: [-1.55, 1.1, 0] },  // هیرو
  ...
]
```

اگه هم `pos` و هم `target` رو به‌اندازهٔ یکسان به چپ ببری، لیوان می‌ره سمت راست
کادر. همین ترفند لیوان رو کنار پنل انتخاب مواد نگه می‌داره.

### محاسبهٔ درصدها

هر ماده یک عدد `parts` داره. درصدش = سهمش تقسیم بر مجموع سهم‌ها. کد در
`store.js`:

```js
const share = entry.parts / totalParts     // مثلاً 4/10 = 0.4
```

و بعد هر لایه یک بازهٔ `from` تا `to` می‌گیره (۰ تا ۱) که ازش ارتفاعش داخل لیوان
درمیاد. یعنی چیزی که تو لیوان می‌بینی **دقیقاً** همون درصدیه که کنارش نوشته شده.

---

## ۵. وصل کردن به جنگو

فرانت سه تا آدرس صدا می‌زنه. اینا رو تو بک‌اندت بساز:

### مدل‌ها

```python
# menu/models.py
from django.db import models

class Ingredient(models.Model):
    CATEGORIES = [('base', 'Base'), ('fruit', 'Fruit'), ('boost', 'Boost')]

    name         = models.CharField(max_length=80)
    slug         = models.SlugField(unique=True)
    category     = models.CharField(max_length=10, choices=CATEGORIES)
    color        = models.CharField(max_length=7)          # مثل "#FF8A1E"
    price        = models.DecimalField(max_digits=6, decimal_places=2)
    note         = models.CharField(max_length=160, blank=True)
    # مقادیر تغذیه‌ای، همه به ازای هر ۱۰۰ میلی‌لیتر
    kcal         = models.PositiveIntegerField(default=0)
    sugar_g      = models.FloatField(default=0)
    protein_g    = models.FloatField(default=0)
    vitamin_c_mg = models.FloatField(default=0)
    is_active    = models.BooleanField(default=True)

class Drink(models.Model):                      # نوشیدنی‌های آماده
    name    = models.CharField(max_length=80)
    slug    = models.SlugField(unique=True)
    tagline = models.CharField(max_length=160, blank=True)

class DrinkItem(models.Model):
    drink      = models.ForeignKey(Drink, related_name='items', on_delete=models.CASCADE)
    ingredient = models.ForeignKey(Ingredient, on_delete=models.PROTECT)
    parts      = models.PositiveSmallIntegerField(default=1)

class Order(models.Model):
    size       = models.CharField(max_length=1)   # S / M / L
    total      = models.DecimalField(max_digits=7, decimal_places=2)
    status     = models.CharField(max_length=20, default='queued')
    created_at = models.DateTimeField(auto_now_add=True)

class OrderItem(models.Model):
    order      = models.ForeignKey(Order, related_name='items', on_delete=models.CASCADE)
    ingredient = models.ForeignKey(Ingredient, on_delete=models.PROTECT)
    parts      = models.PositiveSmallIntegerField()
```

### سریالایزرها

مهم: اسم فیلدها باید **دقیقاً** همینا باشن، چون فرانت با همین کلیدها می‌خونه.

```python
# menu/serializers.py
from rest_framework import serializers
from .models import Ingredient, Drink, DrinkItem, Order, OrderItem

class IngredientSerializer(serializers.ModelSerializer):
    class Meta:
        model  = Ingredient
        fields = ['id', 'slug', 'name', 'category', 'color', 'price',
                  'kcal', 'sugar_g', 'protein_g', 'vitamin_c_mg', 'note']

class DrinkItemSerializer(serializers.ModelSerializer):
    class Meta:
        model  = DrinkItem
        fields = ['ingredient', 'parts']      # ingredient یعنی id ماده

class DrinkSerializer(serializers.ModelSerializer):
    items = DrinkItemSerializer(many=True, read_only=True)

    class Meta:
        model  = Drink
        fields = ['id', 'slug', 'name', 'tagline', 'items']
```

### ویوها و آدرس‌ها

```python
# menu/views.py
from rest_framework import generics
from .models import Ingredient, Drink
from .serializers import IngredientSerializer, DrinkSerializer

class IngredientList(generics.ListAPIView):
    queryset         = Ingredient.objects.filter(is_active=True)
    serializer_class = IngredientSerializer

class DrinkList(generics.ListAPIView):
    queryset         = Drink.objects.prefetch_related('items')
    serializer_class = DrinkSerializer
```

```python
# urls.py
urlpatterns = [
    path('api/menu/ingredients/', IngredientList.as_view()),
    path('api/menu/drinks/',      DrinkList.as_view()),
    path('api/orders/',           OrderCreate.as_view()),
]
```

### ثبت سفارش — یک نکتهٔ امنیتی

قیمتی که مرورگر نشون می‌ده فقط برای نمایشه. **هیچ‌وقت قیمتی که از مرورگر میاد رو
ذخیره نکن** — دوباره روی سرور حسابش کن:

```python
# menu/views.py
from decimal import Decimal
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status

BASE_PRICE = Decimal('3.50')
SIZE_FACTOR = {'S': Decimal('0.8'), 'M': Decimal('1.0'), 'L': Decimal('1.3')}

class OrderCreate(APIView):
    def post(self, request):
        size  = request.data.get('size', 'M')
        items = request.data.get('items', [])
        if size not in SIZE_FACTOR or not items:
            return Response({'detail': 'bad request'}, status=status.HTTP_400_BAD_REQUEST)

        total = BASE_PRICE
        rows  = []
        for item in items:
            ingredient = Ingredient.objects.get(pk=item['ingredient'], is_active=True)
            parts      = max(1, min(8, int(item['parts'])))
            total     += ingredient.price * Decimal(parts) / 2
            rows.append((ingredient, parts))

        order = Order.objects.create(size=size, total=total * SIZE_FACTOR[size])
        OrderItem.objects.bulk_create(
            OrderItem(order=order, ingredient=ing, parts=p) for ing, p in rows
        )
        return Response({'id': order.id, 'status': order.status},
                        status=status.HTTP_201_CREATED)
```

اگه ویوت `SessionAuthentication` داشته باشه، فرانت خودش کوکی `csrftoken` رو
می‌خونه و توی هدر `X-CSRFToken` می‌فرسته — کاری لازم نیست بکنی.

---

## ۶. انتشار (deploy)

**راه ساده — جنگو خودش فایل‌ها رو سرو کنه:**

```bash
cd frontend && npm run build     # خروجی: frontend/dist/
```

```python
# settings.py
STATICFILES_DIRS = [BASE_DIR / 'frontend' / 'dist']
TEMPLATES[0]['DIRS'] = [BASE_DIR / 'frontend' / 'dist']
```

```python
# urls.py — آخرین مسیر، تا بقیهٔ آدرس‌ها اول چک بشن
from django.views.generic import TemplateView
urlpatterns += [re_path(r'^.*$', TemplateView.as_view(template_name='index.html'))]
```

**راه جدا:** فرانت روی هاست استاتیک (Netlify / Liara / نگینکس)، و متغیر
`VITE_API_BASE` رو روی آدرس جنگو بذار. اون‌وقت `django-cors-headers` لازم داری.

---

## ۷. کارهایی که احتمالاً می‌خوای بکنی

| می‌خوام… | برو سراغ |
| --- | --- |
| اسم و متن‌ها رو عوض کنم | `src/ui/Hero.jsx`، `Story.jsx`، `Menu.jsx` |
| رنگ‌های سایت رو عوض کنم | بالای `src/styles.css`، بخش `:root` |
| شکل لیوان رو عوض کنم | عددهای `CUP` در `src/three/cupProfile.js` |
| موادِ منو رو عوض کنم | `src/data/mock.js` (یا از پنل ادمین جنگو) |
| سقف تعداد مواد رو عوض کنم | `MAX_INGREDIENTS` و `MAX_TOTAL_PARTS` در `src/store.js` |
| فرمول قیمت رو عوض کنم | `selectTotals` در `src/store.js` **و** ویوی سفارش در جنگو |
| جای لیوان تو هر بخش رو عوض کنم | آرایهٔ `SHOTS` در `src/three/Scene.jsx` |

---

## ۸. چیزهایی که عمداً انجام نشدن

- **سبد خرید و پرداخت.** الان دکمهٔ سفارش یک POST می‌فرسته و جواب می‌گیره. سبد
  چندتایی و درگاه پرداخت باید بعداً اضافه بشه.
- **احراز هویت کاربر.** فرانت کوکی سشن جنگو رو می‌فرسته، ولی صفحهٔ ورود نداره.
- **چندزبانه بودن.** سایت انگلیسی و LTR ئه. اگه فارسی خواستی، `dir="rtl"` روی
  `<html>` و یک فونت فارسی (مثل وزیرمتن) لازمه، و چند تا `margin` باید قرینه بشه.

هر کدوم از اینا رو خواستی، بگو تا اضافه کنم.
