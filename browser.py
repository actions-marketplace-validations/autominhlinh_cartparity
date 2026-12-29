"""Offline acceptance and baseline. Run from the CartParity directory."""
import json, os, tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parent
target = root / 'docs' / 'index.html'
dest = Path(os.environ.get('CARTPARITY_RESULTS') or tempfile.mkdtemp())
dest.mkdir(exist_ok=True, parents=True)
expected = ['DIFF','DIFF','REVIEW','REVIEW','DIFF','MATCH','DIFF','MATCH',
            'REVIEW','MATCH','REVIEW','DIFF','MATCH','REVIEW']
errors, requests, rows = [], [], []
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('CHROME_BIN'), headless=True)
    page = browser.new_page(offline=True, accept_downloads=True)
    page.set_default_timeout(4000)
    page.on('pageerror', lambda _: errors.append('script'))
    page.on('request', lambda r: requests.append('remote') if r.url.startswith(('http:', 'https:')) else None)
    page.goto(target.as_uri())
    def result():
        return json.loads(page.locator('pre').text_content())
    def fits():
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    def click(selector):
        page.locator(selector).click()
    def download(selector):
        with page.expect_download() as el:
            click(selector)
        return json.loads(el.value.path().read_text(encoding='utf8'))
    for width in [320,390,768,1280]:
        page.set_viewport_size({'width':width,'height':960})
        for i, verdict in enumerate(expected):
            if width<780:
                page.select_option('#choose',str(i))
            elif i<6:
                page.locator('nav button').nth(i).click()
            else:
                page.select_option('#more',str(i))
            fits()
            assert result()['verdict']==verdict
            assert page.get_attribute('#answer','data-v')==verdict
            if width==390:
                # Independent comparison of rendered cells. No verdict data used.
                values=page.locator('tbody tr').evaluate_all(
                    'rs=>rs.map(r=>[r.cells[1].textContent,r.cells[2].textContent])')
                total=values[-1][0]==values[-1][1]
                lines=all(a==b for a,b in values)
                rows.append({'case':i+1,'expected':verdict,'observed':result()['verdict'],
                             'total_equal':total,'lines_equal':lines})
            if i==1 and width in [390,1280]:
                page.screenshot(path=dest/f'view-{width}.png',full_page=True)
        click('#reset')
        assert result()['payableDelta']==500
        click('#edit')
        fits()
        page.keyboard.press('Escape')
        assert not page.locator('dialog').is_visible()
    click('#guide')
    store=download('#content button:nth-of-type(1)')
    agent=download('#content button:nth-of-type(2)')
    assert [store,agent]==[json.loads((root/'docs'/f'{side}.json').read_text()) for side in ['store','agent']]
    click('#close')
    click('#import')
    click('#content .primary')
    assert page.inner_text('#error')
    inputs=page.locator('input[type=file]')
    inputs.nth(0).set_input_files(str(root/'docs/store.json'))
    def upload(blob):
        inputs.nth(1).set_input_files({'name':'test.json','mimeType':'application/json','buffer':blob})
        click('#content .primary')
    upload(b'{' )
    page.get_by_text('Check both files.',exact=False).wait_for()
    upload(b' '*65537)
    assert page.inner_text('#error')
    def drop(n,q):
        page.locator('.drop').nth(n).evaluate("""(el,text)=>{
          const transfer=new DataTransfer();
          transfer.items.add(new File([text],'example.json',{type:'application/json'}));
          el.dispatchEvent(new DragEvent('drop',{dataTransfer:transfer,bubbles:true,cancelable:true}));
        }""",json.dumps(q))
    drop(0,store)
    drop(1,agent)
    click('#content .primary')
    page.locator('dialog').wait_for(state='hidden')
    assert result()['payableDelta']==0 and len(result()['changes'])==2
    assert download('#report')==result()
    assert 'mug-blue' not in json.dumps(result())
    click('#import')
    drop(0,store)
    drop(1,{**agent,'buyer':'synthetic-private'})
    click('#content .primary')
    page.locator('dialog').wait_for(state='hidden')
    assert result()['verdict']=='REVIEW'
    assert 'synthetic-private' not in json.dumps(download('#report'))
    click('#reset')
    click('#edit')
    click('#content .primary')
    assert 'Confirm' in page.inner_text('#error')
    page.check('#same')
    page.fill('#fee1','1.001')
    click('#content .primary')
    assert 'decimal' in page.inner_text('#error')
    page.fill('#fee1','0')
    click('#content .primary')
    assert 'total' in page.inner_text('#error')
    page.fill('#total1','13')
    click('#content .primary')
    assert result()['verdict']=='MATCH'
    click('#edit')
    page.select_option('#currency','JPY')
    assert not page.input_value('#fee1')
    for j in ['0','1']:
        for k,v in zip(['items','shipping','fee','discount','tax','total'],['100','0','0','0','0','100']):
            page.fill('#'+k+j,v)
    page.check('#same')
    page.fill('#items1','100.1')
    click('#content .primary')
    assert 'decimal' in page.inner_text('#error')
    click('#close')
    page.locator('nav button').nth(1).focus()
    page.keyboard.press('Enter')
    assert result()['verdict']=='DIFF' and result()['payableDelta']==0
    click('summary')
    assert page.locator('pre').is_visible()
    page.reload()
    assert result()['payableDelta']==500
    assert page.evaluate('localStorage.length + sessionStorage.length')==0
    assert not requests and not errors
    report={'browser':browser.version,'widths':[320,390,768,1280],'rows':rows,
            'network_requests':len(requests),'script_errors':len(errors),
            'checks':['reset','keyboard','entry','tax and scale validation','empty input','malformed file',
                      'oversize','drop','sample downloads','result download','private field rejection','reload']}
    browser.close()
(dest/'browser.json').write_text(json.dumps(report,indent=2),encoding='utf8')
print(json.dumps({k:v for k,v in report.items() if k!='rows'}))
