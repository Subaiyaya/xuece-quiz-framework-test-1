"""產生 docs/a2ui/catalog.json（A2UI v1.0 目錄），並用官方 schema 檢查目錄與範例。
用法：python tools/ai-card-qa/make_catalog.py [官方 specification/v1_0 資料夾]"""
import json, os, sys
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '../..'))
CT = 'common_types.json#/$defs/'
S = lambda d: {'$ref': CT + 'DynamicString', 'description': d}
N = lambda d: {'$ref': CT + 'DynamicNumber', 'description': d}
def comp(name, desc, props, req): return {'type': 'object', 'description': desc, 'properties': {'component': {'const': name}, **props}, 'required': ['component', *req]}
components = {
  'Column': comp('Column', '由上到下排列其他元件。', {'children': {'$ref': CT + 'ChildList', 'description': '元件 id 陣列；不支援樣板寫法。'}}, ['children']),
  'Text': comp('Text', '一段文字，只認 **粗體** 與 [出處]。', {'text': S('文字')}, ['text']),
  'StepCard': comp('StepCard', '一步一步看的卡片，只供閱讀，沒有作答或計分。', {'title': S('標題'), 'steps': {'description': '2 到 12 步，或用 @path 綁到步驟陣列。', 'oneOf': [{'type': 'array', 'minItems': 2, 'maxItems': 12, 'items': {'$ref': '#/$defs/Step'}}, {'$ref': CT + 'DataBinding'}]}, 'note': S('全部看完後出現的一句重點')}, ['title', 'steps']),
  'ThinLensDiagram': comp('ThinLensDiagram', '空氣中薄透鏡成像圖。數值由網頁計算。', {'title': S('標題'), 'power': N('屈光力，D，−20 到 20'), 'objectDistance': N('物距，cm，−200 到 60，不可為 0，實物為負')}, ['power', 'objectDistance']),
  'VertexDistanceDiagram': comp('VertexDistanceDiagram', '眼鏡換算隱形眼鏡圖。數值由網頁計算。', {'title': S('標題'), 'spectaclePower': N('眼鏡度數，D，−20 到 20'), 'vertexDistance': N('頂點距離，mm，0 到 20')}, ['spectaclePower', 'vertexDistance']),
  'RefractionDiagram': comp('RefractionDiagram', '平面介面的折射與全反射圖。數值由網頁計算。', {'title': S('標題'), 'n1': N('入射側折射率，1 到 2.5'), 'n2': N('折射側折射率，1 到 2.5'), 'incidenceAngle': N('入射角，度，0 到 89，從法線量')}, ['n1', 'n2', 'incidenceAngle']),
}
catalog = {
  '$schema': 'https://json-schema.org/draft/2020-12/schema', 'protocolVersion': '1.0', 'title': '刷題地牢 AI 助教互動卡', 'catalogId': 'quiz-dungeon:tutor-cards:1',
  'description': '只供閱讀的步驟卡與三種可調光學圖。', 'instructions': '一則回答最多一個畫面；圖只給起始值，不要給算好的答案。',
  'components': components, 'functions': {},
  '$defs': {'anyComponent': {'oneOf': [{'$ref': '#/components/' + k} for k in components], 'discriminator': {'propertyName': 'component'}}, 'anyFunction': {'not': {}},
            'Step': {'type': 'object', 'properties': {'text': S('這一步，一句話'), 'why': S('為什麼（可省略）')}, 'required': ['text']}},
}
with open(os.path.join(ROOT, 'docs/a2ui/catalog.json'), 'w', encoding='utf-8', newline='\n') as f: json.dump(catalog, f, ensure_ascii=False, indent=2); f.write('\n')
if len(sys.argv) > 1:
    import regex, jsonschema._keywords as K, jsonschema
    from referencing import Registry, Resource
    from referencing.jsonschema import DRAFT202012
    K.re = regex                                     # 官方 schema 用到 \p{XID_Start}，內建 re 不支援
    J = lambda n: json.load(open(os.path.join(sys.argv[1], 'json', n), encoding='utf-8'))
    BASE = 'https://a2ui.org/specification/v1_0/'
    reg = Registry().with_resources([(BASE + n, Resource.from_contents(J(n), DRAFT202012)) for n in ('common_types.json', 'agent_to_renderer.json', 'catalog_definition.json')]
        + [(BASE + 'local_catalog.json', Resource.from_contents({**catalog, '$id': BASE + 'local_catalog.json'}, DRAFT202012))])
    V = lambda ref: jsonschema.Draft202012Validator({'$ref': BASE + ref}, registry=reg)
    V('catalog_definition.json').validate(catalog)
    ex = json.load(open(os.path.join(ROOT, 'docs/a2ui/examples.json'), encoding='utf-8')); n = 0
    for e in ex['good']:
        for msg in e['messages']:
            V('agent_to_renderer.json').validate(msg)
            for c in next(iter(v for k, v in msg.items() if k != 'version')).get('components', []): V('local_catalog.json#/$defs/anyComponent').validate(c); n += 1
    # 對照：檢查器真的會擋壞資料
    assert not V('agent_to_renderer.json').is_valid({'version': 'v1.0', 'createSurface': {'surfaceId': 'x'}})
    assert not V('local_catalog.json#/$defs/anyComponent').is_valid({'id': 'root', 'component': 'ThinLensDiagram', 'power': '5'})
    print(f'官方 v1.0 schema：目錄合格，{len(ex["good"])} 個範例、{n} 個元件合格，2 個壞資料有擋下')
