import { ComponentFixture, TestBed } from '@angular/core/testing';

import { App } from './app';

describe('App', () => {
  let fixture: ComponentFixture<App>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
    }).compileComponents();

    fixture = TestBed.createComponent(App);
    fixture.detectChanges();
  });

  it('hosts the supply and distribution dashboard', () => {
    expect(fixture.nativeElement.querySelector('h1')?.textContent).toContain(
      'Supply and distribution dashboard',
    );
  });
});
