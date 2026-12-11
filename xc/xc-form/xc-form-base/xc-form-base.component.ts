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
import { AfterContentInit, ChangeDetectionStrategy, Component, effect, ElementRef, HostBinding, inject, Input, input, Injector, output, Output } from '@angular/core';
import { FormControl, ValidatorFn, Validators } from '@angular/forms';

import { coerceBoolean } from '../../../base';
import { I18nService, LocaleService } from '../../../i18n';
import { xcFormTranslations_deDE } from '../locale/xc-translations.de-DE';
import { xcFormTranslations_enUS } from '../locale/xc-translations.en-US';


export enum FloatStyle {
    never = 'never',
    auto = 'auto',
    always = 'always'
}


@Component({
    changeDetection: ChangeDetectionStrategy.Eager, template: '' })
export class XcFormComponent implements AfterContentInit {
    protected readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
    protected readonly i18n = inject(I18nService);
    protected readonly injector = inject(Injector);


    protected _compact = false;
    protected _semiCompact = false;
    protected _label = '';
    protected _iconTooltip = '';
    protected _ariaLabel = '';

    readonly floatLabel = input<FloatStyle>(FloatStyle.always, { alias: 'xc-form-field-floatlabel' });

    i18nContext: string | null = null;


    @Input()
    set label(value: string) {
        this._label = value;
    }


    get label(): string {
        return this.resolveTranslation(this._label);
    }


    @Input()
    set iconTooltip(value: string) {
        this._iconTooltip = value;
    }


    get iconTooltip(): string {
        return this.resolveTranslation(this._iconTooltip);
    }


    @Input('xc-form-field-aria-label')
    set ariaLabel(value: string) {
        this._ariaLabel = value;
    }


    get ariaLabel(): string {
        return this.resolveTranslation(this._ariaLabel) || this.label;
    }


    @HostBinding('class.compact')
    @Input({alias: 'xc-form-field-compact', transform: coerceBoolean})
    set compact(value: boolean) {
        this._compact = value;
    }


    get compact(): boolean {
        return this._compact;
    }


    @HostBinding('class.nolabel')
    protected get _xc_nolabel(): boolean {
        return !this.label || this.floatLabel() === FloatStyle.never;
    }

    protected readonly localeService: LocaleService = inject<LocaleService>(LocaleService);


    ngAfterContentInit() {
        this.i18nContext = this.element.nativeElement.getAttribute('xc-i18n');
    }


    protected resolveTranslation(key: string): string {
        if (!key) {
            return '';
        }
        if (this.i18nContext === null) {
            return key;
        }

        const translationKey = this.i18nContext
            ? this.i18nContext + '.' + key
            : key;
        return this.i18n.translateSignal(translationKey)();
    }
}


export type XcFormErrorMessageCase = 'default' | 'uppercase' | 'lowercase' | 'capitalize';

function normalizeErrorMessageCase(value: XcFormErrorMessageCase | string): XcFormErrorMessageCase {
    const normalizedValue = (value ?? '').toString().trim().toLowerCase();
    return normalizedValue === 'uppercase' || normalizedValue === 'lowercase' || normalizedValue === 'capitalize' ? normalizedValue : 'default';
}

@Component({
    changeDetection: ChangeDetectionStrategy.Eager, template: '' })
export class XcFormBaseComponent extends XcFormComponent implements AfterContentInit {

    protected _indicateChanges = false;
    protected _readonly = false;
    protected _errorMessageCase: XcFormErrorMessageCase = 'default';
    protected _errorMessageCaseExplicitlySet = false;
    protected _placeholder = '';

    readonly formControl = new FormControl();

    @Output()
    readonly valueChange = this.formControl.valueChanges;

    readonly valueKeydown = output<KeyboardEvent>();

    // eslint-disable-next-line @angular-eslint/no-output-native
    readonly focus = output<FocusEvent>();

    // eslint-disable-next-line @angular-eslint/no-output-native
    readonly blur = output<FocusEvent>();

    readonly errorFunc = input<(key: string, data: any) => string>(undefined, { alias: 'xc-form-field-errorfunc' });


    @Input({alias: 'xc-form-field-error-message-case', transform: normalizeErrorMessageCase})
    set errorMessageCase(value: XcFormErrorMessageCase) {
        this._errorMessageCaseExplicitlySet = true;
        this._errorMessageCase = value;
    }


    get errorMessageCase(): XcFormErrorMessageCase {
        return this._errorMessageCase;
    }


    @Input('xc-form-field-callback')
    set callback(callback: (component: this) => void) {
        callback?.(this);
    }


    @HostBinding('class.indicatechanges')
    @Input({alias: 'xc-form-field-indicatechanges', transform: coerceBoolean})
    set indicateChanges(value: boolean) {
        this._indicateChanges = value;
    }


    get indicateChanges(): boolean {
        return this._indicateChanges;
    }


    @HostBinding('class.noerror')
    protected get _xc_noerror(): boolean {
        return !this.errorVisible;
    }


    @Input()
    set value(value: any) {
        this.formControl.setValue(value);
    }


    get value(): any {
        return this.formControl.value;
    }


    @Input({transform: coerceBoolean})
    set disabled(value: boolean) {
        if (value) {
            this.formControl.disable({ emitEvent: false });
        } else {
            this.formControl.enable({ emitEvent: false });
        }
    }


    get disabled(): boolean {
        return this.formControl.disabled;
    }


    @Input({transform: coerceBoolean})
    set readonly(value: boolean) {
        this._readonly = value;
    }


    get readonly(): boolean {
        return this._readonly;
    }


    @Input()
    set placeholder(value: string) {
        this._placeholder = value;
    }


    get placeholder(): string {
        // space needed for style "align-items: baseline;" in class ".items-row" for proper alignment when text is missing
        return this.resolveTranslation(this._placeholder) || ' ';
    }


    get errorVisible(): boolean {
        return this.formControl.errors !== null && this.formControl.touched && !this.readonly;
    }


    /** Validator message without field name. */
    get errorMessage(): string {
        if (!this.formControl.errors) {
            return '';
        }
        const errorFunc = (key: string, data: any): string => {
            switch (key) {
                case 'email': return this.i18n.translateInstant('zeta.xc-form-base.email');
                case 'max': return this.i18n.translateInstant('zeta.xc-form-base.max') + data.max;
                case 'min': return this.i18n.translateInstant('zeta.xc-form-base.min') + data.min;
                case 'maxlength': return this.i18n.translateInstant('zeta.xc-form-base.maxlength') + data.requiredLength;
                case 'minlength': return this.i18n.translateInstant('zeta.xc-form-base.minlength') + data.requiredLength;
                case 'number': {
                    const format = (<string>data.format.toString()).toLowerCase();
                    const formatKey = `zeta.xc-form-base.number-format.${format}`;
                    const translatedFormat = this.i18n.hasTranslation(formatKey)
                        ? this.i18n.translateInstant(formatKey)
                        : format;
                    return this.i18n.translateInstant('zeta.xc-form-base.number', { key: '$0', value: translatedFormat.toUpperCase() });
                }
                case 'required': return this.i18n.translateInstant('zeta.xc-form-base.required');
                case 'pattern': return this.i18n.translateInstant('zeta.xc-form-base.pattern') + data.requiredPattern;
                case 'ipv4': return this.i18n.translateInstant('zeta.xc-form-base.ipv4');
                case 'ipv6': return this.i18n.translateInstant('zeta.xc-form-base.ipv6');
                case 'ip': return this.i18n.translateInstant('zeta.xc-form-base.ip');
                case 'message': return data.message || this.i18n.translateInstant('zeta.xc-form-base.message');
                default: return key;
            }
        };
        return Object.keys(this.formControl.errors).map(
            key => {
                // @ts-expect-error(TODO:)
                const data = this.formControl.errors[key];
                const errorFuncValue = this.errorFunc();
                const error = errorFuncValue ? errorFuncValue(key, data) : null;
                const message = error || errorFunc(key, data);
                return this.transformErrorMessageCase(message);
            }
        ).join(', ');
    }


    /** Field name + validator message for screen readers on blur. */
    get errorContent(): string {
        const message = this.errorMessage;
        const fieldName = (this.ariaLabel || '').trim();
        if (!message || !fieldName) {
            return message;
        }
        return this.i18n.translateInstant(
            'zeta.xc-form-base.error-with-field',
            { key: '$0', value: fieldName },
            { key: '$1', value: message }
        );
    }

    readonly tabIndex = input<number>(0, { alias: 'xc-form-field-tab-index' });

    constructor() {
        super();

        this.i18n.setTranslations(LocaleService.EN_US, xcFormTranslations_enUS);
        this.i18n.setTranslations(LocaleService.DE_DE, xcFormTranslations_deDE);
    }


    ngAfterContentInit() {
        super.ngAfterContentInit();
        this.applyInheritedErrorMessageCase();

    }


    onkeydown(event: KeyboardEvent) {
        this.valueKeydown.emit(event);
        // stop bubbling up if someone presses the "Delete"-Key
        if (event.key === 'Delete' || event.code === 'Delete') {
            event.stopPropagation();
        }
    }


    addValidator(validator: ValidatorFn) {
        const composedValidators = Validators.compose([this.formControl.validator, validator]);
        this.formControl.setValidators(composedValidators);
    }


    protected transformErrorMessageCase(message: string): string {
        if (!message) {
            return message;
        }

        switch (this.errorMessageCase) {
            case 'uppercase':
                return message.toUpperCase();
            case 'lowercase':
                return message.toLowerCase();
            case 'capitalize':
                return message
                    .toLowerCase()
                    .replace(/\b\p{L}/gu, (char: string) => char.toUpperCase());
            default:
                return message;
        }
    }


    protected applyInheritedErrorMessageCase(): void {
        if (this._errorMessageCaseExplicitlySet) {
            return;
        }
        const inheritedErrorMessageCase = this.element.nativeElement.closest('[xc-form-field-error-message-case]')
            ?.getAttribute('xc-form-field-error-message-case');
        // @ts-expect-error(TODO:)
        this._errorMessageCase = normalizeErrorMessageCase(inheritedErrorMessageCase);
    }
}
