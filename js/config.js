/* הגדרות האתר – למלא אחרי הפעלת השרת (ראו הוראות) */
window.NIGUN_CONFIG = {
  API_URL: 'https://script.google.com/macros/s/AKfycbxezJyCYt9aCLyKGokdxd0a6wlWfmJVa3y6P_NUmvCqIJSjTbUGSR3YSgfsmqswkVD86A/exec',            // ה-Web app URL של Google Apps Script
  CLIENT_ID: '490058669621-2q0ckdqojg5fo3ki3cfkold7l0mg22b5.apps.googleusercontent.com'           // ה-Client ID של כניסה עם Google
};

/* רשימת הניגונים הבסיסית. אחרי שהשרת פועל, הרשימה נטענת מהגיליון (לשונית weeks). */
window.BASE_WEEKS = [
  {n:1, title:"די הויכע נשמה", parsha:"דברים - חזון", date:"ד' אב תשפ\"ו", tape:"רננו צדיקים א'", i:1, of:6, part:"ג", page:273},
  {n:2, title:"די הייליגע מנורה", parsha:"ואתחנן - נחמו", date:"י\"א אב תשפ\"ו", tape:"רננו צדיקים א'", i:2, of:6, part:"ג", page:280},
  {n:3, title:"די שנעלע ישועה", parsha:"עקב", date:"י\"ח אב תשפ\"ו", tape:"רננו צדיקים א'", i:3, of:6, part:"ג", page:286},
  {n:4, title:"געבראכט משיח'ן", parsha:"ראה", date:"כ\"ה אב תשפ\"ו", tape:"רננו צדיקים א'", i:4, of:6, part:"ג", page:294},
  {n:5, title:"דער נס אין וואלד", parsha:"שופטים", date:"ב' אלול תשפ\"ו", tape:"רננו צדיקים א'", i:5, of:6, part:"ג", page:302},
  {n:6, title:"דער רבי האט געהאלטן ווארט", parsha:"כי תצא", date:"ט' אלול תשפ\"ו", tape:"רננו צדיקים א'", i:6, of:6, part:"ג", page:310},
  {n:7, title:"דער נייער ניגון", parsha:"כי תבוא", date:"ט\"ז אלול תשפ\"ו", tape:"בעל שם טוב ב'", i:1, of:8, part:"ג", page:63},
  {n:8, title:"מען זוכט דעם בעל שם", parsha:"נצבים וילך", date:"כ\"ג אלול תשפ\"ו", tape:"בעל שם טוב ב'", i:2, of:8, part:"ג", page:69},
  {n:9, title:"געפונען דעם בעל שם", parsha:"בראשית", date:"כ\"ט תשרי תשפ\"ז", tape:"בעל שם טוב ב'", i:3, of:8, part:"ג", page:73},
  {n:10, title:"די שטילע חתונה", parsha:"נח", date:"ו' חשון תשפ\"ז", tape:"בעל שם טוב ב'", i:4, of:8, part:"ג", page:79},
  {n:11, title:"אין די בערג", parsha:"לך לך", date:"י\"ג חשון תשפ\"ז", tape:"בעל שם טוב ב'", i:5, of:8, part:"ג", page:87},
  {n:12, title:"דער בעל שם'ס רבי", parsha:"תולדות", date:"ד' כסלו תשפ\"ז", tape:"בעל שם טוב ב'", i:6, of:8, part:"ג", page:93},
  {n:13, title:"ער פארשטייט נישט זיין שוואגער", parsha:"ויגש", date:"ט' טבת תשפ\"ז", tape:"בעל שם טוב ב'", i:7, of:8, part:"ג", page:98},
  {n:14, title:"ישועות", parsha:"ויחי", date:"ט\"ז טבת תשפ\"ז", tape:"בעל שם טוב ב'", i:8, of:8, part:"ג", page:103, audio:"audio/w14.mp3"},
  {n:15, title:"נאך גארנישט געלערנט", parsha:"שמות", date:"כ\"ג טבת תשפ\"ז", tape:"מידות", i:1, of:9, part:"ב", page:4, audio:"audio/m1.mp3"}
];
