/*
 * - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -
 * Copyright 2023 Xyna GmbH, Germany
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *  http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 * - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -
 */
import { Subscription } from 'rxjs';

import { NgClass, NgTemplateOutlet } from '@angular/common';
import { AfterContentInit, AfterViewInit, ChangeDetectionStrategy, ChangeDetectorRef, Component, ContentChild, ElementRef, HostBinding, inject, Input, OnDestroy, OutputRefSubscription, Signal, signal, ViewChild } from '@angular/core';
import { MatSort, MatSortHeader } from '@angular/material/sort';
import { MatCell, MatCellDef, MatColumnDef, MatFooterCell, MatFooterCellDef, MatFooterRow, MatFooterRowDef, MatHeaderCell, MatHeaderCellDef, MatHeaderRow, MatHeaderRowDef, MatRow, MatRowDef, MatTable } from '@angular/material/table';

import { A11yService, ScreenreaderPriority } from '../../a11y';
import { XoObject } from '../../api';
import { coerceBoolean } from '../../base';
import { I18nService, LocaleService } from '../../i18n';
import { XcIdentityDataWrapper } from '../shared/xc-data-wrapper';
import { XcOptionItemString } from '../shared/xc-item';
import { XcSortDirection, XcSortDirectionFromString, XcSortDirectionToLabel } from '../shared/xc-sort';
import { XcVarDirective } from '../shared/xc-var.directive';
import { XcIconButtonComponent } from '../xc-button/xc-icon-button.component';
import { XcAutocompleteDataWrapper, XcFormAutocompleteComponent } from '../xc-form/xc-form-autocomplete/xc-form-autocomplete.component';
import { XcFormBaseComponent } from '../xc-form/xc-form-base/xc-form-base.component';
import { XcProgressBarComponent } from '../xc-progress-bar/xc-progress-bar.component';
import { XcFormAutocompleteTemplate, XcFormInputTemplate, XcFormTemplate, XcTemplate } from '../xc-template/xc-template';
import { XcTemplateComponent } from '../xc-template/xc-template.component';
import { XcTooltipDirective } from '../xc-tooltip/xc-tooltip.directive';
import { xcTableTranslations_deDE } from './locale/xc-translations.de-DE';
import { xcTableTranslations_enUS } from './locale/xc-translations.en-US';
import { XcTableDetailDirective } from './xc-table-detail.directive';
import { XcTableColumn, XcTableDataSource } from './xc-table-data-source';


@Component({
    selector: 'xc-table',
    templateUrl: './xc-table.component.html',
    styleUrls: ['./xc-table.component.scss'],
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [MatTable, MatSort, MatColumnDef, MatHeaderCellDef, MatHeaderCell, XcProgressBarComponent, MatFooterCellDef, MatFooterCell, XcIconButtonComponent, MatSortHeader, XcTemplateComponent, MatCellDef, MatCell, NgClass, NgTemplateOutlet, XcVarDirective, XcTooltipDirective, MatHeaderRowDef, MatHeaderRow, MatFooterRowDef, MatFooterRow, MatRowDef, MatRow]
})
export class XcTableComponent implements AfterContentInit, AfterViewInit, OnDestroy {
    private readonly cdRef = inject(ChangeDetectorRef);
    private readonly elementRef = inject(ElementRef<HTMLElement>);
    private readonly _a11y = inject(A11yService);
    private readonly _i18n = inject(I18nService);

    /** Localized MatSortHeader aria description (Material default is English "Sort"). Uses framework _i18n, not data-source i18n. */
    protected readonly sortActionDescription =
        this._i18n.translateSignal('zeta.xc-table.sort-action-description');


    private _allowSort = false;
    private _allowFilter = false;
    private _allowSelect = false;
    private _allowActivate = false;
    private _multiSelect = false;
    private _cellSelect = false;
    private _lazyUpdate = false;
    private _visibleActions = false;
    private _leadingActions = false;
    // @ts-expect-error(TODO:)
    private _dataSource: XcTableDataSource<any>;
    private _dataSourceSubscriptions = new Array<Subscription>();
    // @ts-expect-error(TODO:)
    private _matSort: MatSort;

    /** Internal expand state when parent does not bind xc-table-detailexpanded */
    private readonly internallyExpandedKeys = new Set<string>();

    /** Opt-in under-row detail template. When absent, table behaviour is unchanged. */
    @ContentChild(XcTableDetailDirective)
    detailDirective: XcTableDetailDirective | undefined;

    private readonly filterTemplates = new Map<string, {
        template: XcFormTemplate<any, any>;
        component?: XcFormBaseComponent;
    }>();
    private readonly filterTemplateSubscriptions: OutputRefSubscription[] = [];

    // @ts-expect-error(TODO:)
    private tbody: HTMLTableSectionElement;
    // @ts-expect-error(TODO:)
    private thead: HTMLTableSectionElement;

    // @ts-expect-error(TODO:)
    private focusViaTabDetectionSubscription: Subscription;
    private scrollPositionsBeforeTab: { element: HTMLElement; top: number; left: number }[] | null = null;
    private tabFocusPending = false;

    private clearTabScrollState() {
        this.tabFocusPending = false;
        this.scrollPositionsBeforeTab = null;
    }

    private getScrollableAncestors(from: HTMLElement): HTMLElement[] {
        const ancestors: HTMLElement[] = [];
        let element: HTMLElement | null = from;

        while (element && element !== document.documentElement) {
            const style = getComputedStyle(element);
            const overflowY = style.overflowY;
            const overflowX = style.overflowX;
            const canScrollY = (overflowY === 'auto' || overflowY === 'scroll' || overflowY === 'overlay')
                && element.scrollHeight > element.clientHeight;
            const canScrollX = (overflowX === 'auto' || overflowX === 'scroll' || overflowX === 'overlay')
                && element.scrollWidth > element.clientWidth;

            if (canScrollY || canScrollX) {
                ancestors.push(element);
            }
            element = element.parentElement;
        }

        return ancestors;
    }

    private saveScrollPositions() {
        this.scrollPositionsBeforeTab = this.getScrollableAncestors(this.elementRef.nativeElement).map(element => ({
            element,
            top: element.scrollTop,
            left: element.scrollLeft
        }));
    }

    private restoreScrollPositions() {
        if (!this.scrollPositionsBeforeTab) {
            return;
        }
        for (const position of this.scrollPositionsBeforeTab) {
            position.element.scrollTop = position.top;
            position.element.scrollLeft = position.left;
        }
    }

    private readonly onDocumentKeyDown = (event: KeyboardEvent) => {
        if (event.key === 'Tab') {
            this.saveScrollPositions();
            this.tabFocusPending = true;
        } else if (event.key !== 'Shift') {
            this.clearTabScrollState();
        }
    };

    private readonly onDocumentMouseDown = () => {
        this.clearTabScrollState();
    };

    private readonly onTableFocusIn = (event: FocusEvent) => {
        if (event.target === this.tbody) {
            if (this.tabFocusPending && this.scrollPositionsBeforeTab) {
                const snapshot = this.scrollPositionsBeforeTab;
                this.restoreScrollPositions();
                requestAnimationFrame(() => {
                    for (const position of snapshot) {
                        position.element.scrollTop = position.top;
                        position.element.scrollLeft = position.left;
                    }
                });
            }
            return;
        }

        const target = event.target as HTMLElement;
        const rowEl = target.closest('tr');
        if (rowEl && this.tbody?.contains(rowEl)) {
            requestAnimationFrame(() => this.focusRowElement(rowEl));
        }

        this.clearTabScrollState();
    };

    constructor() {
        const _i18n = this._i18n;

        _i18n.setTranslations(LocaleService.EN_US, xcTableTranslations_enUS);
        _i18n.setTranslations(LocaleService.DE_DE, xcTableTranslations_deDE);
    }


    ngAfterContentInit() {
        // Detail template ContentChild is available here — refresh view if under-row detail is opted in
        if (this.hasDetailTemplate) {
            this.cdRef.markForCheck();
        }
    }


    ngAfterViewInit() {
        void Promise.resolve().then(() => {
            if (!this.lazyUpdate) {
                this.dataSource.refresh();
            }
        });

        // make table body focusable and set key listener
        const xcTable: HTMLElement = this.elementRef.nativeElement;
        const table = xcTable.querySelector('table');
        // @ts-expect-error(TODO:)
        table.setAttribute('role', 'table');
        // @ts-expect-error(TODO:)
        this.thead = xcTable.querySelector('thead');
        // @ts-expect-error(TODO:)
        this.tbody = xcTable.querySelector('tbody');
        this.tbody.setAttribute('tabindex', '0');
        this.tbody.onkeydown = this.keyDown.bind(this);

        document.addEventListener('keydown', this.onDocumentKeyDown, true);
        document.addEventListener('mousedown', this.onDocumentMouseDown, true);
        this.elementRef.nativeElement.addEventListener('focusin', this.onTableFocusIn, true);

        this.focusViaTabDetectionSubscription = this._a11y.emitElementFocusStateChange(this.tbody).subscribe(state => {
            if (state.type === 'focus' && state.achieved === 'keyboard') {
                const tabIntoTable = this.tabFocusPending;

                if (tabIntoTable) {
                    this.restoreScrollPositions();
                }

                let row = this.getFocusedRow();
                let rowEl = this.getFocusedRowElement();

                if ((!row || !rowEl) && this.tbody) {
                    // focus the first row
                    row = this.dataSource.rows[0];
                    // @ts-expect-error(TODO:)
                    rowEl = this.tbody.querySelector('tr');

                    if (row && rowEl) {
                        this.focusRow(row);
                        this.cdRef.detectChanges();
                    }
                }

                this.clearTabScrollState();
            }
        });
    }


    ngOnDestroy(): void {
        this.unsubscribeDataSource();
        document.removeEventListener('keydown', this.onDocumentKeyDown, true);
        document.removeEventListener('mousedown', this.onDocumentMouseDown, true);
        this.elementRef.nativeElement.removeEventListener('focusin', this.onTableFocusIn, true);

        if (this.focusViaTabDetectionSubscription) {
            this.focusViaTabDetectionSubscription.unsubscribe();
        }
    }


    private unsubscribeDataSource() {
        this._dataSourceSubscriptions.forEach(subscription => subscription.unsubscribe());
        this._dataSourceSubscriptions = [];
    }


    private updateDataSourceSort() {
        if (this.matSort && this.dataSource) {
            this.dataSource.setSortPathAndDirection(
                this.getPathFromId(this.matSort.active),
                XcSortDirectionFromString(this.matSort.direction)
            );
        }
    }


    private updateMatSort() {
        if (this.matSort && this.dataSource) {
            const column = this.dataSource.columns.find(c => c.path === this.dataSource.getSortPath());
            if (column) {
                this.matSort.active = this.getColumnID(column);
            }
            switch (this.dataSource.getSortDirection()) {
                case XcSortDirection.asc:
                    this.matSort.direction = 'asc';
                    break;
                case XcSortDirection.dsc:
                    this.matSort.direction = 'desc';
                    break;
                default:
                    this.matSort.direction = '';
                    this.matSort.active = '';
            }
        }
    }


    get i18n(): I18nService {
        // use i18n service from data source, if available
        if (this.dataSource && this.dataSource.i18n) {
            return this.dataSource.i18n;
        }
        // use zeta's i18n service
        return this._i18n;
    }

    get translateLabels(): boolean {
        return this.dataSource && this.dataSource.translateLabels;
    }


    @ViewChild(MatSort, {static: false})
    set matSort(value: MatSort) {
        this._matSort = value;
        this.matSort.sortChange.subscribe(() => this.updateDataSourceSort());
        this.updateMatSort();
    }


    get matSort(): MatSort {
        return this._matSort;
    }


    @Input('xc-table-datasource')
    set dataSource(value: XcTableDataSource<any>) {
        this.unsubscribeDataSource();
        this.filterTemplates.clear();
        this.internallyExpandedKeys.clear();
        this._dataSource = value;
        if (this.dataSource) {
            // subscribe to sort changes
            this.updateMatSort();
            this._dataSourceSubscriptions.push(
                this.dataSource.sortChange.subscribe(() => this.updateMatSort())
            );
            // subscribe to mark for changes
            this._dataSourceSubscriptions.push(
                this.dataSource.markForChange.subscribe(() => this.cdRef.markForCheck())
            );
            // subscribe to data changes
            this._dataSourceSubscriptions.push(
                this.dataSource.dataChange.subscribe(() => {
                    this.filterTemplates.clear();
                    this.filterTemplateSubscriptions.forEach(subscription => subscription.unsubscribe());
                    this.filterTemplateSubscriptions.splice(0);
                })
            );
        }
    }


    get dataSource(): XcTableDataSource<any> {
        return this._dataSource;
    }


    @Input({ alias: 'xc-table-allowsort', transform: coerceBoolean })
    set allowSort(value: boolean) {
        this._allowSort = value;
    }


    get allowSort(): boolean {
        return this._allowSort;
    }


    @Input({ alias: 'xc-table-allowfilter', transform: coerceBoolean })
    set allowFilter(value: boolean) {
        this._allowFilter = value;
    }


    get allowFilter(): boolean {
        return this._allowFilter;
    }


    @Input({ alias: 'xc-table-allowactivate', transform: coerceBoolean })
    set allowActivate(value: boolean) {
        this._allowActivate = value;
    }


    get allowActivate(): boolean {
        return this._allowActivate;
    }


    @HostBinding('class.allowselect')
    @Input({ alias: 'xc-table-allowselect', transform: coerceBoolean })
    set allowSelect(value: boolean) {
        this._allowSelect = value;
    }


    get allowSelect(): boolean {
        return this._allowSelect;
    }


    @Input({ alias: 'xc-table-multiselect', transform: coerceBoolean })
    set multiSelect(value: boolean) {
        this._multiSelect = value;
    }


    get multiSelect(): boolean {
        return this._multiSelect;
    }


    @HostBinding('class.cellselect')
    @Input({ alias: 'xc-table-cellselect', transform: coerceBoolean })
    set cellSelect(value: boolean) {
        this._cellSelect = value;
    }


    get cellSelect(): boolean {
        return this._cellSelect;
    }


    @Input({ alias: 'xc-table-lazyupdate', transform: coerceBoolean })
    set lazyUpdate(value: boolean) {
        this._lazyUpdate = value;
    }


    get lazyUpdate(): boolean {
        return this._lazyUpdate;
    }


    @Input({ alias: 'xc-table-visibleactions', transform: coerceBoolean })
    set visibleActions(value: boolean) {
        this._visibleActions = value;
    }


    get visibleActions(): boolean {
        return this._visibleActions;
    }


    /** Render row actions in a leading Actions column (default: false). */
    @Input({alias: 'xc-table-leading-actions', transform: coerceBoolean})
    set leadingActions(value: boolean) {
        this._leadingActions = value;
    }


    get leadingActions(): boolean {
        return this._leadingActions;
    }


    /**
     * Optional predicate controlling which rows show their under-row detail.
     * When omitted and a detail template is present, xc-table manages expand state internally.
     */
    @Input('xc-table-detailexpanded')
    detailExpanded?: (row: any) => boolean;


    /**
     * Optional id for the detail <tr> (e.g. for scroll-into-view after expand).
     */
    @Input('xc-table-detailrowid')
    detailRowId?: (row: any) => string;


    get hasDetailTemplate(): boolean {
        return !!this.detailDirective?.templateRef;
    }


    isDetailExpanded(row: any): boolean {
        if (!this.hasDetailTemplate) {
            return false;
        }
        if (this.detailExpanded) {
            return this.detailExpanded(row);
        }
        return this.internallyExpandedKeys.has(this.getDetailExpandKey(row));
    }


    /**
     * Toggle under-row detail for a row. Prefer binding xc-table-detailexpanded for external control;
     * this updates internal state when that input is not set.
     */
    toggleDetail(row: any) {
        if (!this.hasDetailTemplate) {
            return;
        }
        if (this.detailExpanded) {
            // Parent owns expand state — callers should update it (e.g. via actionElements)
            this.cdRef.markForCheck();
            return;
        }
        const key = this.getDetailExpandKey(row);
        if (this.internallyExpandedKeys.has(key)) {
            this.internallyExpandedKeys.delete(key);
        } else {
            this.internallyExpandedKeys.add(key);
        }
        this.cdRef.markForCheck();
    }


    getDetailRowId(row: any): string | null {
        if (!this.detailRowId) {
            return null;
        }
        return this.detailRowId(row) || null;
    }


    private getDetailExpandKey(row: any): string {
        if (row && typeof row.uniqueKey === 'string' && row.uniqueKey) {
            return row.uniqueKey;
        }
        return String(this.getRowIndex(row));
    }


    @HostBinding('class.refreshing')
    get refreshing(): boolean {
        return this.dataSource && this.dataSource.refreshing;
    }


    get columns(): XcTableColumn[] {
        if (!this.dataSource) {
            return [];
        }
        if (!this.leadingActions) {
            return this.dataSource.columns;
        }
        return [this.getLeadingActionColumn(), ...this.dataSource.columns];
    }


    get columnPaths(): string[] {
        return this.columns.map(column => column.path);
    }


    get columnIds(): string[] {
        return this.columns.map(column => this.getColumnID(column));
    }


    get columnNames(): string[] {
        return this.columns.map(column => this.resolveDynamicString(column.name));
    }


    private get actionColumnPath(): string {
        return '__leading_actions__';
    }


    getLeadingActionColumn(): XcTableColumn {
        return {
            path: this.actionColumnPath,
            name: signal('xcTable.actionsColumnHeader'),
            disableSort: true,
            disableFilter: true,
            shrink: true
        };
    }


    getPathFromId(id: string) {
        return id.substring(0, id.indexOf('\0'));
    }


    getColumnID(column: XcTableColumn): string {
        return [column.path, column.name, column.disableSort ?? false, column.disableFilter ?? false, column.filterTooltip ?? '', column.filterMultiselect ?? false].join('\0');
    }


    getAriaSortForColumn(column: XcTableColumn): string {
        if (this.dataSource.getSortPath() === column.path) {
            const sortDirection = this.dataSource.getSortDirection();
            return XcSortDirectionToLabel(sortDirection);
        }
        // @ts-expect-error(TODO:)
        return null;
    }


    getColumnFilterAriaLabel(name: string): string {
        return this.i18n.translateInstant('Input field for filtering of $0', {
            key: '$0',
            value: this.i18n.translateInstant(name || 'this column')
        });
    }

    getColumnLabel(column: XcTableColumn): string {
        if (this.leadingActions && column.path === this.actionColumnPath) {
            return this._i18n.translateSignal('xcTable.actionsColumnHeader')();
        }
        const name = this.resolveDynamicString(column.name) || '';
        return this.translateLabels ? this.i18n.translateSignal(name)() : name;
    }

    protected resolveDynamicString(value?: Signal<string> | string): string {
        return typeof value === 'function'
            ? value()
            : value ?? '';
    }


    getColumnFilterValue(path: string): string {
        return this.dataSource
            ? this.dataSource.getFilter(path)
            : '';
    }


    getColumnFilterTemplate(column: XcTableColumn): XcTemplate | any {
        if (this.dataSource) {
            const path = column.path;
            let filter = this.filterTemplates.get(path);
            // create new template
            if (!filter) {
                // @ts-expect-error(TODO:)
                filter = { template: undefined };
                const filterEnum = this.dataSource.filterEnums.get(path);
                if (filterEnum) {
                    // autocomplete template
                    // @ts-expect-error(TODO:)
                    filter.template = new XcFormAutocompleteTemplate(new XcAutocompleteDataWrapper(
                        () => this.dataSource.getFilter(path),
                        (value: any) => this.dataSource.setFilter(path, value),
                        filterEnum
                    ));
                    // @ts-expect-error(TODO:)
                    if (filter.template instanceof XcFormAutocompleteTemplate) {
                        if (this.dataSource.filterEnumsAsInput.has(path)) {
                            // @ts-expect-error(TODO:)
                            filter.template.asInput = true;
                            // @ts-expect-error(TODO:)
                            filter.template.suffix = 'clear';
                        } else if (this.dataSource.filterEnumsAsMultiselect.has(path) || column.filterMultiselect) {
                            // @ts-expect-error(TODO:)
                            filter.template.asDropdown = true;
                            // @ts-expect-error(TODO:)
                            filter.template.asMultiselect = true;
                            // @ts-expect-error(TODO:)
                            filter.template.multiSelectCallback = (value: string) => {
                                this.dataSource.setFilter(path, value);
                                this.dataSource.applyFilters();
                            };
                        } else {
                            // @ts-expect-error(TODO:)
                            filter.template.asDropdown = true;
                        }
                    }
                } else {
                    // forminput template
                    // @ts-expect-error(TODO:)
                    filter.template = new XcFormInputTemplate(
                        new XcIdentityDataWrapper(
                            () => this.dataSource.getFilter(path),
                            (value: any) => this.dataSource.setFilter(path, value)
                        )
                    );
                }
                // @ts-expect-error(TODO:)
                filter.template.disabled = column.disableFilter;
                // @ts-expect-error(TODO:)
                filter.template.compact = true;
                // @ts-expect-error(TODO:)
                filter.template.tooltip = this.resolveDynamicString(column.filterTooltip);
                // @ts-expect-error(TODO:)
                filter.template.callback = component => {
                    // @ts-expect-error(TODO:)
                    filter.component = component;
                    // set value and option of component because the datawrapper resets unknown options when autocomplete is used as input
                    if (component instanceof XcFormAutocompleteComponent && this.dataSource.filterEnumsAsInput.has(path)) {
                        component.value = this.dataSource.getFilter(path);
                        component.option = XcOptionItemString(component.value);
                    }
                    this.filterTemplateSubscriptions.push(
                        // @ts-expect-error(TODO:)
                        filter.component.valueKeydown.subscribe((event: KeyboardEvent) => {
                            if (event.key === 'Enter') {
                                this.dataSource.applyFilters();
                            }
                        })
                    );
                };
                // @ts-expect-error(TODO:)
                this.filterTemplates.set(path, filter);
            }
            // return template
            // @ts-expect-error(TODO:)
            return filter.template;
        }
    }


    getCellData(row: any, path: string): XcTemplate[] | any {
        if (this.leadingActions && path === this.actionColumnPath) {
            return '';
        }
        return this.dataSource
            ? this.dataSource.resolve(row, path)
            : undefined;
    }


    resolveCellValue(value: XcTemplate[] | any): any {
        return typeof value === 'function'
            ? value()
            : value;
    }


    getCellStyles(row: any, path: string): string[] {
        return this.dataSource && this.dataSource.stylesFunction
            ? this.dataSource.stylesFunction(row, path)
            // @ts-expect-error(TODO:)
            : undefined;
    }


    mouseDown(event: MouseEvent) {
        if (event.shiftKey) {
            // shift is used to mark multiple rows as selected, so the event
            // must be prevented to disable text-seleciton inside the table
            event.preventDefault();
        }
    }


    keyDown(event: KeyboardEvent) {
        const row = this.getFocusedRow();
        const rowEl = this.getFocusedRowElement();
        if (event.key === 'ArrowUp' || event.key === 'Up') {
            const wrapped = this.getRowIndex(row) === 0;
            this.focusRow(this.getPrevRow(row));
            this.cdRef.detectChanges();
            if (wrapped) {
                this.scrollToBottom();
            } else {
                this.focusRowElement(this.getPrevRowElement(rowEl));
            }
            event.preventDefault();
        }
        if (event.key === 'ArrowDown' || event.key === 'Down') {
            const wrapped = this.getRowIndex(row) === this.dataSource.rows.length - 1;
            this.focusRow(this.getNextRow(row));
            this.cdRef.detectChanges();
            if (wrapped) {
                this.scrollToTop();
            } else {
                this.focusRowElement(this.getNextRowElement(rowEl));
            }
            event.preventDefault();
        }
        if (event.key === 'Enter' || event.key === ' ') {
            this.selectRow(row, event.ctrlKey, event.shiftKey);
        }
        if (event.ctrlKey && (event.key === 'ArrowRight' || event.key === 'Right')) {
            this.dataSource.selectionModel.activate(row);
            event.preventDefault();
            // so that the xc-table-component updates css classes and stylings
            this.cdRef.detectChanges();
        }
        if (event.ctrlKey && (event.key === 'ArrowLeft' || event.key === 'Left')) {
            if (this.isRowActivated(row)) {
                this.dataSource.selectionModel.activate(null);
            }
            event.preventDefault();
            // so that the xc-table-component updates css classes and stylings
            this.cdRef.detectChanges();
        }
    }

    private scrollToTop() {
        this.elementRef.nativeElement.scrollTop = 0;
    }

    private scrollToBottom() {
        const parent = this.elementRef.nativeElement;
        parent.scrollTop = parent.scrollHeight;
    }

    getRowIndex(row: any): number {
        return this.dataSource
            ? this.dataSource.rows.indexOf(row)
            : -1;
    }


    getPrevRow(row: any): any {
        if (this.dataSource) {
            let idx = this.getRowIndex(row) - 1;
            if (idx < 0) {
                idx += this.dataSource.rows.length;
            }
            return this.dataSource.rows[idx];
        }
    }


    getPrevRowElement(row: HTMLTableRowElement): HTMLTableRowElement {
        // @ts-expect-error(TODO:)
        return row ? (row.previousElementSibling || row.parentElement.children[row.parentElement.children.length - 1]) as HTMLTableRowElement : null;
    }


    getNextRow(row: any): any {
        if (this.dataSource) {
            let idx = this.getRowIndex(row) + 1;
            if (idx > this.dataSource.rows.length - 1) {
                idx -= this.dataSource.rows.length;
            }
            return this.dataSource.rows[idx];
        }
    }


    getNextRowElement(row: HTMLTableRowElement): HTMLTableRowElement {
        // @ts-expect-error(TODO:)
        return row ? (row.nextElementSibling || row.parentElement.children[0]) as HTMLTableRowElement : null;
    }


    // @ts-expect-error(TODO:)
    getSelectedRows(): any[] {
        if (this.dataSource) {
            return this.dataSource.selectionModel.selection;
        }
    }


    getFocusedRow(): any {
        if (this.dataSource) {
            return this.dataSource.selectionModel.focused;
        }
    }


    getFocusedRowElement(): HTMLTableRowElement {
        let focusedRows: HTMLTableRowElement;
        if (this.tbody) {
            // @ts-expect-error(TODO:)
            focusedRows = this.tbody.querySelector('tr.focused');
        }
        // @ts-expect-error(TODO:)
        return focusedRows;
    }


    doubleClickRow(row: any) {
        if (this.allowActivate) {
            this.dataSource.selectionModel.activate(row);
        }
    }


    focusRow(row: any) {
        this.dataSource.selectionModel.focus(row);
        // screenreader only (read row)
        if (row instanceof XoObject) {
            // TODO - if a column.path resolves to XcTemplate it returns the template instead of a primitive
            // Possible Solution: If it resolves to XcTemplate, then it could call toString()
            // it's up to the developer that toString() returns a string with the essential information
            const colTexts = this.columns.map<string>(column => this.getColumnLabel(column) + ' : ' + this.resolveCellValue(row.resolve(column.path)));
            this._a11y.screenreaderSpeak(colTexts.join(', '), ScreenreaderPriority.Assertive);
        }
    }

    private getVisibleHeaderBottomOffset(): number {
        const parent = this.elementRef.nativeElement;
        const parentRect = parent.getBoundingClientRect();
        let visibleBottom = parentRect.top;

        if (this.thead) {
            for (const row of Array.from(this.thead.querySelectorAll('tr'))) {
                const rect = row.getBoundingClientRect();
                if (rect.bottom > parentRect.top && rect.top < parentRect.bottom) {
                    visibleBottom = Math.max(visibleBottom, rect.bottom);
                }
            }
        }

        return Math.max(0, visibleBottom - parentRect.top);
    }



    focusRowElement(element: HTMLTableRowElement) {
        const parent = this.elementRef.nativeElement;
        const topOffset = this.getVisibleHeaderBottomOffset();

        const elementTop = element.offsetTop;
        const elementBottom = elementTop + element.offsetHeight;
        const viewTop = parent.scrollTop + topOffset;
        const viewBottom = parent.scrollTop + parent.clientHeight;

        if (elementTop < viewTop) {
            parent.scrollTop = elementTop - topOffset;
        } else if (elementBottom > viewBottom) {
            parent.scrollTop = elementBottom - parent.clientHeight;
        }
    }


    selectRow(row: any, ctrl = false, shift = false) {
        if (row && this.dataSource && this.allowSelect && !this.cellSelect) {
            // regard multi selection only if it is enabled and either control key or shift key is pressed
            if (this.multiSelect && ctrl) {
                this.dataSource.selectionModel.toggle(row);
            } else if (this.multiSelect && shift) {
                this.dataSource.selectionModel.rangeSelect(this.dataSource.rows, row);
            } else {
                this.dataSource.selectionModel.combineOperations(() => {
                    // if it is not already selected, select the row
                    this.dataSource.selectionModel.clear();
                    this.dataSource.selectionModel.select(row);
                });
            }
        }
    }


    selectCell(row: any, path: string, ctrl: boolean, shift: boolean) {
        if (row && this.dataSource && this.allowSelect && this.cellSelect) {
            // regard multi selection only if it is enabled and either control key or shift key is pressed
            if (this.multiSelect && ctrl) {
                this.dataSource.selectionModel.subToggle(row, path);
            } else if (this.multiSelect && shift) {
                this.dataSource.selectionModel.subRangeSelect(this.dataSource.rows, row, this.columnPaths, path);
            } else {
                this.dataSource.selectionModel.combineOperations(() => {
                    // if it is not already selected, select the row
                    this.dataSource.selectionModel.clear();
                    this.dataSource.selectionModel.subSelect(row, path);
                });
            }
        }
    }


    isRowFocused(row: any): boolean {
        return !this.cellSelect && this.dataSource && this.dataSource.selectionModel.isFocused(row);
    }


    isRowSelected(row: any): boolean {
        return !this.cellSelect && this.dataSource && this.dataSource.selectionModel.isSelected(row);
    }


    isRowActivated(row: any): boolean {
        return !this.cellSelect && this.dataSource && this.dataSource.selectionModel.isActivated(row);
    }


    isCellSelected(row: any, path: string): boolean {
        return this.cellSelect && this.dataSource && this.dataSource.selectionModel.isSubSelected(row, path);
    }


    loadMoreData() {
        if (this.dataSource && this.dataSource.moreDataAvailable && !this.dataSource.refreshing) {
            this.dataSource.moreData.next();
        }
    }


    @HostBinding('class.no-columns')
    get noColumns(): boolean {
        return !this.dataSource || !this.dataSource.columns.length;
    }


    @HostBinding('class.no-rows')
    get noRows(): boolean {
        return !this.dataSource || !this.dataSource.rows.length;
    }


    get noData(): boolean {
        return this.noColumns || this.noRows;
    }


    get noDataLabel(): string {
        const requestErrorMessage = this.dataSource?.requestErrorMessage;

        if (requestErrorMessage) {
            return this.i18n.translateSignal(requestErrorMessage)();
        }

        let dataError = 'data';

        if (this.noColumns && !this.noRows) {
            dataError = 'columns';
        }

        if (this.noRows && !this.noColumns) {
            dataError = 'rows';
        }

        const requestState = this.dataSource && this.dataSource.limit === 0 ? 'requested' : 'available';
        const key = `no ${dataError} ${requestState}!`;

        return this.i18n.translateSignal(key)();
    }
}
