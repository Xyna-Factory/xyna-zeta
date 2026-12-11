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
import { I18nTranslation } from '@zeta/i18n';


export const xcFormTranslations_enUS: I18nTranslation[] = [
    // XcFormGenericPanelComponent
    // XcPredefinedTablePanelDefinitionComponent
    // XcTablePanelDefinitionComponent
    { key: 'maximize', value: 'Maximize' },
    { key: 'standard', value: 'Standard' },
    { key: 'close', value: 'Close' },
    { key: 'resize', value: 'Resize' },
    { key: 'collapse-toggle', value: 'Expand/Collapse' },
    { key: 'refresh', value: 'Refresh' },
    { key: 'clear-filters', value: 'Clear Filters' },

    // tooltips for suffixes
    { key: 'zeta.xc-form-input.clear', value: 'Clear Content' },
    { key: 'zeta.xc-form-input.visibility', value: 'Show Password' },
    { key: 'zeta.xc-form-input.visibility_off', value: 'Obfuscate Password' },
    { key: 'zeta.xc-form-input.expand_more', value: 'Show Options' },

    // error content
    { key: 'zeta.xc-form-base.email', value: 'VALUE IS NOT AN EMAIL' },
    { key: 'zeta.xc-form-base.max', value: 'MAXIMUM VALUE IS ' },
    { key: 'zeta.xc-form-base.min', value: 'MINIMUM VALUE IS ' },
    { key: 'zeta.xc-form-base.maxlength', value: 'MAXIMUM LENGTH IS ' },
    { key: 'zeta.xc-form-base.minlength', value: 'MINIMUM LENGTH IS ' },
    { key: 'zeta.xc-form-base.number', value: 'VALUE IS NOT A $0 NUMBER' },
    { key: 'zeta.xc-form-base.number-format.decimal', value: 'DECIMAL' },
    { key: 'zeta.xc-form-base.number-format.float', value: 'FLOAT' },
    { key: 'zeta.xc-form-base.number-format.hexadecimal', value: 'HEXADECIMAL' },
    { key: 'zeta.xc-form-base.number-format.binary', value: 'BINARY' },
    { key: 'zeta.xc-form-base.required', value: 'VALUE REQUIRED' },
    { key: 'zeta.xc-form-base.pattern', value: 'DOES NOT CONFORM TO PATTERN ' },
    { key: 'zeta.xc-form-base.ipv4', value: 'VALUE IS NOT AN IPV4 ADDRESS' },
    { key: 'zeta.xc-form-base.ipv6', value: 'VALUE IS NOT AN IPV6 ADDRESS' },
    { key: 'zeta.xc-form-base.ip', value: 'VALUE IS NOT AN IP ADDRESS' },
    { key: 'zeta.xc-form-base.message', value: 'NO MESSAGE DEFINED' },
    { key: 'zeta.xc-form-base.error-with-field', value: '$0: $1' },

    // multiselect autocomplete translations
    { key: 'zeta.xc-form.autocomplete.cancel', value: 'Cancel' },
    { key: 'zeta.xc-form.autocomplete.apply', value: 'OK' },
    { key: 'zeta.xc-form.autocomplete.selected', value: 'selected' },
    { key: 'zeta.xc-form.autocomplete.not-selected', value: 'not selected' },

    // Workflow defined UI Dialog
    { key: 'definedUi.dialog.close', value: 'Close' }
];
