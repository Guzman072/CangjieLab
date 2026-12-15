import json,sys
repo=sys.argv[1]; out=sys.argv[2]
D=json.load(open(f'{repo}/data/dictionary.json'))
C=json.load(open(f'{repo}/data/common.json'))
dec=json.load(open(f'{repo}/data/decompositions.json'))
freq=[c for c,_ in C if c in D][:3000]
chars={c:D[c] for c in freq}
verified=[e for e in dec['entries'] if e['status']=='verified']
sentences=["今天天氣很好，我們去公園走走。","這家店的珍珠奶茶真的很好喝。","明天早上八點在車站見面喔！","我正在學倉頡，每天練習五分鐘。","下雨了，記得帶傘出門。","老師說：「多打幾次就會記得。」","週末想回家看看爸媽。","這本書我看了兩次，還是很喜歡。","晚上一起吃火鍋好嗎？","謝謝你，今天幫了我很大的忙。"]
miss=sorted({ch for s in sentences for ch in s if '一'<=ch<='鿿' and ch not in D})
print('missing',miss)
for s in sentences:
  for ch in s:
    if ch in D and ch not in chars: chars[ch]=D[ch]
dictall={c:v for c,v in D.items()}
open(out,'w').write('window.CJ='+json.dumps({'freq':freq,'codes':chars,'dec':verified,'sentences':sentences},ensure_ascii=False,separators=(',',':'))+';\nwindow.CJDICT='+json.dumps(dictall,ensure_ascii=False,separators=(',',':'))+';')
print(len(chars))
