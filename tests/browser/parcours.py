from playwright.sync_api import sync_playwright, expect
from pathlib import Path
import os, re, time
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':390,'height':844})
    page.goto(os.environ.get('CAP_TEST_URL', 'http://localhost:8000'))
    page.get_by_role('link',name='Créer mon compte').click()
    page.locator('[name=name]').fill('Enseignant de recette')
    page.locator('[name=email]').fill(f'recette-{time.time_ns()}@example.test')
    for field in ['password','password_confirmation']:
        page.locator(f'[name={field}]').fill('Recette-test-local-493!')
    page.get_by_role('button',name='Créer mon compte').click()
    page.wait_for_url('**/email/verify')
    log=Path('storage/logs/laravel.log').read_text()
    links=re.findall(r'https?://[^/\s]+/email/verify/\d+/[a-f0-9]+\?expires=\d+&signature=[a-f0-9]+',log)
    page.goto(links[-1].replace('&amp;','&').rstrip(').'))
    page.get_by_label('Expérience d’enseignement').select_option('pratique')
    page.get_by_label('Années de pratique').fill('2')
    page.get_by_label('Objectif prioritaire').select_option('confiance')
    page.get_by_role('button',name='Enregistrer mon parcours').click()
    expect(page.get_by_role('heading',name='Créer un climat de confiance')).to_be_visible()
    page.reload()
    expect(page.get_by_label('Années de pratique')).to_have_value('2')
    assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth')
    print('Chromium mobile 390 px : inscription, vérification, sauvegarde, recommandation et reprise validées.')
