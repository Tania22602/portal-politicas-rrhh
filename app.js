(function () {
  'use strict';

  var Logic = window.RRHHLogic;
  if (!Logic) {
    throw new Error('No se cargó src/rrhh-logic.js');
  }

  var STORAGE_KEY = 'andescore_rrhh_requests_v1';

  var TYPE_LABELS = {
    vacaciones: 'Vacaciones',
    permisos: 'Permisos',
    descanso_medico: 'Descanso médico',
    licencias: 'Licencias',
    teletrabajo: 'Teletrabajo'
  };

  var SUBTYPES_BY_TYPE = {
    vacaciones: [
      { value: 'regular', label: 'Descanso vacacional regular' },
      { value: 'fraccionado', label: 'Fraccionamiento vacacional (D. Leg. N.° 1405)' }
    ],
    permisos: [
      { value: 'personal', label: 'Permiso personal compensable' },
      { value: 'cita_medica', label: 'Cita médica / atención ambulatoria' },
      { value: 'tramite', label: 'Trámite documentario / citación oficial' }
    ],
    descanso_medico: [
      { value: 'enfermedad_comun', label: 'Descanso médico (Empleador días 1-20)' },
      { value: 'subsidio_essalud', label: 'Subsidio EsSalud (Desde día 21 - CITT)' }
    ],
    licencias: Object.keys(Logic.LICENSE_SUBTYPES).map(function (key) {
      return { value: key, label: Logic.LICENSE_SUBTYPES[key].label };
    }),
    teletrabajo: [
      { value: 'parcial', label: 'Teletrabajo parcial / híbrido' },
      { value: 'total', label: 'Teletrabajo total temporal' }
    ]
  };

  var state = {
    activeTab: 'policies',
    policyQuery: '',
    policyCategory: 'Todas',
    selectedPolicyId: Logic.POLICIES[0].id,
    requests: loadRequests(),
    boardFilters: {
      query: '',
      status: 'Todos',
      requestType: 'Todos'
    }
  };

  function escapeHtml(text) {
    return String(text == null ? '' : text)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function loadRequests() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          return parsed;
        }
      }
    } catch (e) {
      // Ignorar errores de almacenamiento privado
    }
    return Logic.INITIAL_REQUESTS.slice();
  }

  function saveRequests(list) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    } catch (e) {
      // Ignorar errores de almacenamiento privado
    }
  }

  function formatDateTime(isoStr) {
    if (!isoStr) return '';
    var d = new Date(isoStr);
    if (isNaN(d.getTime())) return isoStr;
    return d.toLocaleString('es-PE', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  function statusCssClass(status) {
    if (status === 'Recibida') return 'status-recibida';
    if (status === 'En revisión') return 'status-en-revision';
    if (status === 'Aprobada') return 'status-aprobada';
    return 'status-rechazada';
  }

  // Navegación por pestañas
  function switchTab(tabName) {
    state.activeTab = tabName;
    var tabButtons = document.querySelectorAll('.tab-btn');
    var panels = document.querySelectorAll('.tab-panel');

    tabButtons.forEach(function (btn) {
      var isTarget = btn.getAttribute('data-tab') === tabName;
      btn.classList.toggle('is-active', isTarget);
      btn.setAttribute('aria-selected', isTarget ? 'true' : 'false');
    });

    panels.forEach(function (panel) {
      var isTarget = panel.id === 'panel-' + tabName;
      panel.classList.toggle('is-active', isTarget);
      panel.hidden = !isTarget;
    });
  }

  // Sección 1: Buscador y detalle de políticas
  function renderPoliciesSection() {
    var matches = Logic.searchPolicies(Logic.POLICIES, state.policyQuery, state.policyCategory);
    var metaEl = document.getElementById('policy-results-meta');
    var listEl = document.getElementById('policies-list');

    metaEl.textContent = matches.length === 1
      ? '1 política encontrada'
      : matches.length + ' políticas encontradas';

    if (matches.length === 0) {
      listEl.innerHTML =
        '<div class="card empty-state">' +
          '<p><strong>No se encontraron políticas</strong> para "' + escapeHtml(state.policyQuery) + '" en la categoría seleccionada.</p>' +
          '<button type="button" class="btn btn-outline btn-sm" id="reset-policies-filter-btn">Mostrar todas las políticas</button>' +
        '</div>';
      document.getElementById('reset-policies-filter-btn').addEventListener('click', function () {
        state.policyQuery = '';
        state.policyCategory = 'Todas';
        document.getElementById('policy-search-input').value = '';
        updateCategoryPills();
        renderPoliciesSection();
      });
      renderPolicyDetail(null);
      return;
    }

    var stillVisible = matches.some(function (p) { return p.id === state.selectedPolicyId; });
    if (!stillVisible) {
      state.selectedPolicyId = matches[0].id;
    }

    listEl.innerHTML = matches.map(function (policy) {
      var selectedClass = policy.id === state.selectedPolicyId ? ' is-selected' : '';
      return (
        '<button type="button" class="policy-item' + selectedClass + '" data-policy-id="' + escapeHtml(policy.id) + '">' +
          '<div class="policy-item-top">' +
            '<span class="policy-code">' + escapeHtml(policy.code) + '</span>' +
            '<span class="policy-category">' + escapeHtml(policy.category) + '</span>' +
          '</div>' +
          '<h3>' + escapeHtml(policy.title) + '</h3>' +
          '<p>' + escapeHtml(policy.summary) + '</p>' +
        '</button>'
      );
    }).join('');

    listEl.querySelectorAll('.policy-item').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.selectedPolicyId = btn.getAttribute('data-policy-id');
        renderPoliciesSection();
      });
    });

    var selectedPolicy = Logic.getPolicyById(matches, state.selectedPolicyId);
    renderPolicyDetail(selectedPolicy);
  }

  function renderPolicyDetail(policy) {
    var detailEl = document.getElementById('policy-detail-card');
    if (!policy) {
      detailEl.innerHTML =
        '<div class="empty-state">' +
          '<p>Selecciona una política de la lista para ver sus pasos y base legal.</p>' +
        '</div>';
      return;
    }

    var rulesHtml = policy.rulesSummary.map(function (r) {
      return '<li>' + escapeHtml(r) + '</li>';
    }).join('');

    var stepsHtml = policy.steps.map(function (s) {
      return '<li>' + escapeHtml(s) + '</li>';
    }).join('');

    var legalHtml = policy.legalBasis.map(function (l) {
      return '<li>' + escapeHtml(l) + '</li>';
    }).join('');

    var ctaHtml = policy.requestType !== 'general'
      ? '<div class="form-actions"><button type="button" class="btn btn-primary" id="use-policy-btn">Registrar solicitud bajo esta política</button></div>'
      : '';

    detailEl.innerHTML =
      '<div class="detail-header">' +
        '<div class="detail-badges">' +
          '<span class="policy-code">' + escapeHtml(policy.code) + '</span>' +
          '<span class="badge badge-accent">' + escapeHtml(policy.category) + '</span>' +
          '<span class="request-type-tag">SLA: ' + escapeHtml(policy.sla) + '</span>' +
        '</div>' +
        '<h3>' + escapeHtml(policy.title) + '</h3>' +
        '<p class="section-subtitle">' + escapeHtml(policy.summary) + '</p>' +
      '</div>' +
      '<div class="detail-section">' +
        '<h4>Alcance</h4>' +
        '<p>' + escapeHtml(policy.audience) + '</p>' +
      '</div>' +
      '<div class="detail-section">' +
        '<h4>Reglas clave</h4>' +
        '<ul>' + rulesHtml + '</ul>' +
      '</div>' +
      '<div class="detail-section">' +
        '<h4>Pasos del proceso</h4>' +
        '<ol>' + stepsHtml + '</ol>' +
      '</div>' +
      '<div class="detail-section legal-box">' +
        '<h4>Base legal peruana aplicable</h4>' +
        '<ul>' + legalHtml + '</ul>' +
      '</div>' +
      ctaHtml;

    var useBtn = document.getElementById('use-policy-btn');
    if (useBtn) {
      useBtn.addEventListener('click', function () {
        document.getElementById('req-type').value = policy.requestType;
        syncFormFieldsForType();
        switchTab('request');
      });
    }
  }

  function updateCategoryPills() {
    document.querySelectorAll('#policy-category-pills .pill').forEach(function (pill) {
      var cat = pill.getAttribute('data-category');
      pill.classList.toggle('is-active', cat === state.policyCategory);
    });
  }

  // Sección 2: Formulario de solicitud
  function renderDemoEmployees() {
    var container = document.getElementById('demo-employees-bar');
    container.innerHTML = Logic.FICTIONAL_EMPLOYEES.map(function (emp) {
      return (
        '<button type="button" class="btn btn-outline btn-sm" data-emp-code="' + escapeHtml(emp.code) + '">' +
          escapeHtml(emp.code) + ' · ' + escapeHtml(emp.name.split(' ')[0]) +
        '</button>'
      );
    }).join('');

    container.querySelectorAll('button').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var code = btn.getAttribute('data-emp-code');
        var emp = Logic.findEmployeeByCode(code);
        if (!emp) return;
        document.getElementById('req-employee-code').value = emp.code;
        clearFormFeedback();
        syncEmployeeFromCode();
      });
    });
  }

  function syncEmployeeFromCode() {
    var codeEl = document.getElementById('req-employee-code');
    var nameEl = document.getElementById('req-employee-name');
    var areaEl = document.getElementById('req-area');
    var balanceEl = document.getElementById('req-balance');
    var errEl = document.getElementById('err-employeeCode');

    var trimmed = typeof codeEl.value === 'string' ? codeEl.value.trim() : '';
    if (!trimmed) {
      nameEl.value = '';
      areaEl.value = '';
      balanceEl.value = '';
      codeEl.classList.remove('is-invalid');
      if (errEl) {
        errEl.textContent = '';
      }
      return null;
    }

    var emp = Logic.findEmployeeByCode(trimmed);
    if (!emp) {
      nameEl.value = '';
      areaEl.value = '';
      balanceEl.value = '';
      codeEl.classList.add('is-invalid');
      if (errEl) {
        errEl.textContent = 'Código no encontrado. Verifica el código (formato EMP-000)';
      }
      return null;
    }

    nameEl.value = emp.name;
    areaEl.value = emp.area;
    balanceEl.value = String(emp.vacationBalance);
    codeEl.classList.remove('is-invalid');
    if (errEl) {
      errEl.textContent = '';
    }
    return emp;
  }

  function populateSubtypeSelect(requestType) {
    var select = document.getElementById('req-subtype');
    var items = SUBTYPES_BY_TYPE[requestType] || [];
    select.innerHTML = items.map(function (item) {
      return '<option value="' + escapeHtml(item.value) + '">' + escapeHtml(item.label) + '</option>';
    }).join('');
  }

  function syncFormFieldsForType(keepSubtype) {
    var requestType = document.getElementById('req-type').value;
    var subtypeEl = document.getElementById('req-subtype');
    var prevSubtype = subtypeEl.value;
    if (!keepSubtype) {
      populateSubtypeSelect(requestType);
    } else if (prevSubtype) {
      subtypeEl.value = prevSubtype;
    }

    var subtype = subtypeEl.value;
    var isVacaciones = requestType === 'vacaciones';
    var isPermisos = requestType === 'permisos';
    var isDescanso = requestType === 'descanso_medico';
    var isLicencias = requestType === 'licencias';
    var isTeletrabajo = requestType === 'teletrabajo';

    document.getElementById('group-balance').hidden = !isVacaciones;
    document.getElementById('group-end-date').hidden = isPermisos;
    document.getElementById('group-start-time').hidden = !isPermisos;
    document.getElementById('group-end-time').hidden = !isPermisos;
    document.getElementById('group-days-per-week').hidden = !(isTeletrabajo && subtype === 'parcial');
    document.getElementById('group-telework-declaration').hidden = !isTeletrabajo;

    document.getElementById('label-start-date').textContent = isPermisos
      ? 'Fecha del permiso *'
      : 'Fecha de inicio *';

    var docGroup = document.getElementById('group-document-ref');
    var docLabel = document.getElementById('label-document-ref');
    var docInput = document.getElementById('req-document-ref');
    var reasonLabel = document.getElementById('label-reason');

    if (isDescanso) {
      docGroup.hidden = false;
      docLabel.textContent = 'Código de certificado médico (CMP) o CITT *';
      docInput.placeholder = subtype === 'subsidio_essalud' ? 'Ej. CITT-A001245' : 'Ej. CMP-078412 o CITT-A001245';
    } else if (isLicencias) {
      var rule = Logic.LICENSE_SUBTYPES[subtype];
      docGroup.hidden = false;
      docLabel.textContent = (rule ? rule.documentLabel : 'Referencia documental') + (rule && rule.requiresDocument ? ' *' : '');
      docInput.placeholder = 'Ej. ACTA-2026-019 o CITT-B00410';
    } else if (isTeletrabajo) {
      docGroup.hidden = false;
      docLabel.textContent = 'Dirección y distrito habitual de teletrabajo (Ley N.° 31572) *';
      docInput.placeholder = 'Ej. Av. Larco 850, Dpto. 402, Miraflores, Lima';
    } else {
      docGroup.hidden = true;
      docInput.value = '';
    }

    if (isPermisos || isDescanso || isLicencias) {
      reasonLabel.textContent = 'Motivo / Sustento *';
    } else {
      reasonLabel.textContent = 'Motivo / Observación (opcional)';
    }

    renderFormPolicyGuide(requestType);
  }

  function renderFormPolicyGuide(requestType) {
    var guideEl = document.getElementById('form-policy-guide');
    var policy = Logic.getPolicyByRequestType(requestType);
    if (!policy) {
      guideEl.innerHTML = '';
      return;
    }

    var rulesHtml = policy.rulesSummary.map(function (r) {
      return '<li>' + escapeHtml(r) + '</li>';
    }).join('');

    var legalHtml = policy.legalBasis.map(function (l) {
      return '<li>' + escapeHtml(l) + '</li>';
    }).join('');

    guideEl.innerHTML =
      '<div class="detail-badges">' +
        '<span class="policy-code">' + escapeHtml(policy.code) + '</span>' +
        '<span class="request-type-tag">' + escapeHtml(policy.sla) + '</span>' +
      '</div>' +
      '<h3>' + escapeHtml(policy.title) + '</h3>' +
      '<div class="hint-banner">' + escapeHtml(policy.validationHint) + '</div>' +
      '<div class="detail-section">' +
        '<h4>Reglas de validación</h4>' +
        '<ul>' + rulesHtml + '</ul>' +
      '</div>' +
      '<div class="detail-section legal-box">' +
        '<h4>Base legal</h4>' +
        '<ul>' + legalHtml + '</ul>' +
      '</div>';
  }

  function clearFormFeedback() {
    var summaryEl = document.getElementById('form-error-summary');
    summaryEl.hidden = true;
    summaryEl.innerHTML = '';

    var successEl = document.getElementById('form-success-banner');
    successEl.hidden = true;
    successEl.innerHTML = '';

    document.querySelectorAll('#request-form .field-error').forEach(function (el) {
      el.textContent = '';
    });
    document.querySelectorAll('#request-form .is-invalid').forEach(function (el) {
      el.classList.remove('is-invalid');
    });
  }

  function collectFormInput() {
    var balanceRaw = document.getElementById('req-balance').value;
    return {
      employeeCode: document.getElementById('req-employee-code').value,
      employeeName: document.getElementById('req-employee-name').value,
      area: document.getElementById('req-area').value,
      requestType: document.getElementById('req-type').value,
      subtype: document.getElementById('req-subtype').value,
      vacationBalance: balanceRaw === '' ? undefined : Number(balanceRaw),
      daysPerWeek: document.getElementById('req-days-per-week').value,
      startDate: document.getElementById('req-start-date').value,
      endDate: document.getElementById('req-end-date').value,
      startTime: document.getElementById('req-start-time').value,
      endTime: document.getElementById('req-end-time').value,
      documentRef: document.getElementById('req-document-ref').value,
      reason: document.getElementById('req-reason').value,
      teleworkDeclaration: document.getElementById('req-telework-declaration').checked
    };
  }

  function displayFormErrors(errors) {
    var fieldMap = {
      employeeCode: 'req-employee-code',
      employeeName: 'req-employee-name',
      area: 'req-area',
      requestType: 'req-type',
      subtype: 'req-subtype',
      daysPerWeek: 'req-days-per-week',
      startDate: 'req-start-date',
      endDate: 'req-end-date',
      startTime: 'req-start-time',
      endTime: 'req-end-time',
      documentRef: 'req-document-ref',
      reason: 'req-reason',
      teleworkDeclaration: 'req-telework-declaration'
    };

    var keys = Object.keys(errors);
    var listItems = keys.map(function (key) {
      var errEl = document.getElementById('err-' + key);
      if (errEl) {
        errEl.textContent = errors[key];
      }
      var inputEl = document.getElementById(fieldMap[key]);
      if (inputEl) {
        inputEl.classList.add('is-invalid');
      }
      return '<li>' + escapeHtml(errors[key]) + '</li>';
    }).join('');

    var summaryEl = document.getElementById('form-error-summary');
    summaryEl.innerHTML =
      '<strong>Corrige los siguientes puntos antes de registrar la solicitud:</strong>' +
      '<ul>' + listItems + '</ul>';
    summaryEl.hidden = false;
    summaryEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function handleFormSubmit(event) {
    event.preventDefault();
    clearFormFeedback();

    var input = collectFormInput();
    var result = Logic.createRequestRecord(input, state.requests);

    if (!result.ok) {
      displayFormErrors(result.errors);
      return;
    }

    state.requests = [result.request].concat(state.requests);
    saveRequests(state.requests);
    renderBoardSection();

    var successEl = document.getElementById('form-success-banner');
    successEl.innerHTML =
      '<strong>Solicitud registrada correctamente.</strong> Código de seguimiento: <strong>' +
      escapeHtml(result.request.id) + '</strong> (' + escapeHtml(result.request.durationLabel) + '). ' +
      '<button type="button" class="btn btn-success btn-sm" id="go-to-board-btn">Ir al tablero</button>';
    successEl.hidden = false;

    document.getElementById('go-to-board-btn').addEventListener('click', function () {
      switchTab('board');
    });

    document.getElementById('req-start-date').value = '';
    document.getElementById('req-end-date').value = '';
    document.getElementById('req-start-time').value = '';
    document.getElementById('req-end-time').value = '';
    document.getElementById('req-document-ref').value = '';
    document.getElementById('req-reason').value = '';
    document.getElementById('req-telework-declaration').checked = false;
  }

  // Sección 3: Tablero de seguimiento
  function renderBoardSection() {
    var stats = Logic.computeBoardStats(state.requests);
    document.getElementById('board-total-badge').textContent = String(stats.total);

    var kpiGrid = document.getElementById('board-kpi-grid');
    kpiGrid.innerHTML =
      '<div class="kpi-card"><div class="kpi-label">Total solicitudes</div><div class="kpi-value">' + stats.total + '</div></div>' +
      '<div class="kpi-card"><div class="kpi-label">Recibida</div><div class="kpi-value">' + stats['Recibida'] + '</div></div>' +
      '<div class="kpi-card"><div class="kpi-label">En revisión</div><div class="kpi-value">' + stats['En revisión'] + '</div></div>' +
      '<div class="kpi-card"><div class="kpi-label">Aprobada</div><div class="kpi-value">' + stats['Aprobada'] + '</div></div>' +
      '<div class="kpi-card"><div class="kpi-label">Rechazada</div><div class="kpi-value">' + stats['Rechazada'] + '</div></div>';

    var filtered = Logic.filterRequests(state.requests, state.boardFilters);
    var boardEl = document.getElementById('board-columns');

    boardEl.innerHTML = Logic.REQUEST_STATUSES.map(function (status) {
      var colItems = filtered.filter(function (r) { return r.status === status; });
      var cardsHtml = colItems.length === 0
        ? '<p class="field-hint">Sin solicitudes en este estado.</p>'
        : colItems.map(renderRequestCard).join('');

      return (
        '<div class="kanban-col">' +
          '<div class="kanban-col-header">' +
            '<span class="status-badge ' + statusCssClass(status) + '">' + escapeHtml(status) + '</span>' +
            '<span class="policy-category">' + colItems.length + '</span>' +
          '</div>' +
          '<div class="kanban-cards">' + cardsHtml + '</div>' +
        '</div>'
      );
    }).join('');

    boardEl.querySelectorAll('[data-action]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var action = btn.getAttribute('data-action');
        var id = btn.getAttribute('data-id');
        if (action === 'detail') {
          openDetailModal(id);
        } else if (action === 'transition') {
          var nextStatus = btn.getAttribute('data-next-status');
          openTransitionModal(id, nextStatus);
        }
      });
    });
  }

  function renderRequestCard(item) {
    var dateText = item.startDate === item.endDate
      ? item.startDate
      : item.startDate + ' → ' + item.endDate;

    var actionButtons = '';
    if (item.status === 'Recibida') {
      actionButtons +=
        '<button type="button" class="btn btn-primary btn-sm" data-action="transition" data-id="' + escapeHtml(item.id) + '" data-next-status="En revisión">Pasar a revisión</button>' +
        '<button type="button" class="btn btn-danger btn-sm" data-action="transition" data-id="' + escapeHtml(item.id) + '" data-next-status="Rechazada">Rechazar</button>';
    } else if (item.status === 'En revisión') {
      actionButtons +=
        '<button type="button" class="btn btn-success btn-sm" data-action="transition" data-id="' + escapeHtml(item.id) + '" data-next-status="Aprobada">Aprobar</button>' +
        '<button type="button" class="btn btn-danger btn-sm" data-action="transition" data-id="' + escapeHtml(item.id) + '" data-next-status="Rechazada">Rechazar</button>';
    }

    actionButtons +=
      '<button type="button" class="btn btn-outline btn-sm" data-action="detail" data-id="' + escapeHtml(item.id) + '">Historial</button>';

    return (
      '<article class="request-card">' +
        '<div class="request-card-top">' +
          '<span class="request-id">' + escapeHtml(item.id) + '</span>' +
          '<span class="request-type-tag">' + escapeHtml(TYPE_LABELS[item.requestType] || item.requestType) + '</span>' +
        '</div>' +
        '<h4>' + escapeHtml(item.employeeName) + '</h4>' +
        '<p class="request-meta">' + escapeHtml(item.employeeCode) + ' · ' + escapeHtml(item.area) + '</p>' +
        '<div class="request-dates">' +
          '<strong>' + escapeHtml(dateText) + '</strong> · ' + escapeHtml(item.durationLabel) +
        '</div>' +
        '<p class="request-note">' + escapeHtml(item.reviewerNote || item.reason || '') + '</p>' +
        '<div class="request-card-actions">' + actionButtons + '</div>' +
      '</article>'
    );
  }

  // Modal de historial y cambio de estado
  function openModal(title, bodyHtml) {
    document.getElementById('modal-title').textContent = title;
    document.getElementById('modal-body').innerHTML = bodyHtml;
    document.getElementById('modal-backdrop').hidden = false;
  }

  function closeModal() {
    document.getElementById('modal-backdrop').hidden = true;
    document.getElementById('modal-body').innerHTML = '';
  }

  function openDetailModal(requestId) {
    var item = state.requests.find(function (r) { return r.id === requestId; });
    if (!item) return;

    var historyHtml = (item.history || []).map(function (h) {
      return (
        '<li>' +
          '<strong>' + escapeHtml(h.status) + '</strong> · ' + escapeHtml(formatDateTime(h.at)) +
          '<br><span>Responsable: ' + escapeHtml(h.actor) + '</span>' +
          '<br><span>' + escapeHtml(h.note) + '</span>' +
        '</li>'
      );
    }).join('');

    var docLine = item.documentRef
      ? '<p><strong>Referencia / Sustento:</strong> ' + escapeHtml(item.documentRef) + '</p>'
      : '';

    var bodyHtml =
      '<div class="detail-badges">' +
        '<span class="policy-code">' + escapeHtml(item.id) + '</span>' +
        '<span class="status-badge ' + statusCssClass(item.status) + '">' + escapeHtml(item.status) + '</span>' +
      '</div>' +
      '<p><strong>Colaborador:</strong> ' + escapeHtml(item.employeeName) + ' (' + escapeHtml(item.employeeCode) + ' — ' + escapeHtml(item.area) + ')</p>' +
      '<p><strong>Tipo:</strong> ' + escapeHtml(item.subtypeLabel) + '</p>' +
      '<p><strong>Periodo / Duración:</strong> ' + escapeHtml(item.startDate) + ' al ' + escapeHtml(item.endDate) + ' (' + escapeHtml(item.durationLabel) + ')</p>' +
      docLine +
      '<p><strong>Motivo del colaborador:</strong> ' + escapeHtml(item.reason || 'Sin observación adicional') + '</p>' +
      '<div class="detail-section">' +
        '<h4>Historial de seguimiento</h4>' +
        '<ul class="timeline">' + historyHtml + '</ul>' +
      '</div>';

    openModal('Seguimiento de ' + item.id, bodyHtml);
  }

  function openTransitionModal(requestId, nextStatus) {
    var item = state.requests.find(function (r) { return r.id === requestId; });
    if (!item) return;

    var isRejection = nextStatus === 'Rechazada';
    var bodyHtml =
      '<form id="transition-form" novalidate>' +
        '<p>Vas a actualizar la solicitud <strong>' + escapeHtml(item.id) + '</strong> de <strong>' + escapeHtml(item.employeeName) + '</strong> al estado <span class="status-badge ' + statusCssClass(nextStatus) + '">' + escapeHtml(nextStatus) + '</span>.</p>' +
        '<div id="transition-error" class="alert alert-error" hidden></div>' +
        '<div class="field-group">' +
          '<label for="transition-actor">Responsable de la revisión</label>' +
          '<input id="transition-actor" type="text" value="Analista RR. HH.">' +
        '</div>' +
        '<div class="field-group" style="margin-top:0.75rem;">' +
          '<label for="transition-comment">' + (isRejection ? 'Motivo del rechazo (obligatorio, mín. 5 caracteres) *' : 'Comentario de seguimiento (opcional)') + '</label>' +
          '<textarea id="transition-comment" rows="3" placeholder="' + (isRejection ? 'Indica claramente el motivo del rechazo...' : 'Nota interna o confirmación de validación...') + '"></textarea>' +
        '</div>' +
        '<div class="form-actions">' +
          '<button type="submit" class="btn ' + (isRejection ? 'btn-danger' : 'btn-primary') + '">Confirmar cambio</button>' +
          '<button type="button" class="btn btn-ghost" id="transition-cancel-btn">Cancelar</button>' +
        '</div>' +
      '</form>';

    openModal('Actualizar estado — ' + item.id, bodyHtml);

    document.getElementById('transition-cancel-btn').addEventListener('click', closeModal);
    document.getElementById('transition-form').addEventListener('submit', function (e) {
      e.preventDefault();
      var actor = document.getElementById('transition-actor').value;
      var comment = document.getElementById('transition-comment').value;
      var result = Logic.transitionRequestStatus(state.requests, requestId, nextStatus, comment, actor);
      if (!result.ok) {
        var errBox = document.getElementById('transition-error');
        errBox.textContent = result.error;
        errBox.hidden = false;
        return;
      }
      state.requests = result.requests;
      saveRequests(state.requests);
      closeModal();
      renderBoardSection();
    });
  }

  function bindEvents() {
    document.querySelectorAll('.tab-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        switchTab(btn.getAttribute('data-tab'));
      });
    });

    document.getElementById('policy-search-input').addEventListener('input', function (e) {
      state.policyQuery = e.target.value;
      renderPoliciesSection();
    });

    document.getElementById('policy-clear-btn').addEventListener('click', function () {
      state.policyQuery = '';
      state.policyCategory = 'Todas';
      document.getElementById('policy-search-input').value = '';
      updateCategoryPills();
      renderPoliciesSection();
    });

    document.querySelectorAll('#policy-category-pills .pill').forEach(function (pill) {
      pill.addEventListener('click', function () {
        state.policyCategory = pill.getAttribute('data-category');
        updateCategoryPills();
        renderPoliciesSection();
      });
    });

    document.getElementById('req-employee-code').addEventListener('input', function () {
      document.getElementById('form-error-summary').hidden = true;
      document.getElementById('form-success-banner').hidden = true;
      syncEmployeeFromCode();
    });

    document.getElementById('req-type').addEventListener('change', function () {
      clearFormFeedback();
      syncFormFieldsForType(false);
    });

    document.getElementById('req-subtype').addEventListener('change', function () {
      syncFormFieldsForType(true);
    });

    document.getElementById('request-form').addEventListener('submit', handleFormSubmit);

    document.getElementById('form-reset-btn').addEventListener('click', function () {
      document.getElementById('request-form').reset();
      clearFormFeedback();
      syncEmployeeFromCode();
      syncFormFieldsForType(false);
    });

    document.getElementById('board-search').addEventListener('input', function (e) {
      state.boardFilters.query = e.target.value;
      renderBoardSection();
    });

    document.getElementById('board-status-filter').addEventListener('change', function (e) {
      state.boardFilters.status = e.target.value;
      renderBoardSection();
    });

    document.getElementById('board-type-filter').addEventListener('change', function (e) {
      state.boardFilters.requestType = e.target.value;
      renderBoardSection();
    });

    document.getElementById('board-reset-demo-btn').addEventListener('click', function () {
      state.requests = Logic.INITIAL_REQUESTS.slice();
      saveRequests(state.requests);
      renderBoardSection();
    });

    document.getElementById('modal-close-btn').addEventListener('click', closeModal);
    document.getElementById('modal-backdrop').addEventListener('click', function (e) {
      if (e.target === e.currentTarget) {
        closeModal();
      }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !document.getElementById('modal-backdrop').hidden) {
        closeModal();
      }
    });
  }

  function init() {
    renderPoliciesSection();
    renderDemoEmployees();
    syncFormFieldsForType(false);
    renderBoardSection();
    bindEvents();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
