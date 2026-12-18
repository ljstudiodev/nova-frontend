<template>
  <div
    v-if="isOpen"
    class="fixed inset-0 bg-black bg-opacity-50 dark:bg-opacity-70 flex items-center justify-center z-50 p-4"
  >
    <div
      class="bg-white dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-500 rounded-xl shadow-2xl dark:shadow-black/50 w-full max-w-5xl overflow-hidden flex flex-col max-h-[92vh]"
    >
      <!-- Header -->
      <div class="modal-header relative text-white px-7 py-5 flex-shrink-0">
        <div class="noise-overlay"></div>
        <div class="relative z-10 flex items-center justify-between">
          <div class="flex items-center gap-4">
            <!-- Avatar or icon -->
            <div class="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center overflow-hidden border-2 border-white/30 flex-shrink-0">
              <img
                v-if="isEditing && (form.avatar || form.photo)"
                :src="form.avatar || form.photo"
                :alt="form.name"
                class="w-full h-full object-cover"
              />
              <svg v-else class="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                  d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
            </div>
            <div>
              <h2 class="text-xl font-bold drop-shadow-sm">
                {{ isEditing ? 'Editar Usuário' : 'Novo Usuário' }}
              </h2>
              <p class="text-white/70 text-sm mt-0.5">
                {{ isEditing ? (form.name || 'Carregando...') : 'Preencha os dados para criar um novo usuário' }}
              </p>
            </div>
          </div>
          <button @click="handleClose" class="text-white/70 hover:text-white transition p-1 rounded-lg hover:bg-white/10">
            <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>

      <!-- Tab Navigation -->
      <div class="flex-shrink-0 bg-white dark:bg-zinc-800 border-b border-zinc-200 dark:border-zinc-600 px-7">
        <nav class="flex gap-1 -mb-px">
          <button
            v-for="tab in tabs"
            :key="tab.id"
            @click="activeTab = tab.id"
            class="flex items-center gap-2 px-4 py-3.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap"
            :class="activeTab === tab.id
              ? 'tab-active border-current'
              : 'border-transparent text-zinc-500 dark:text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 hover:border-zinc-300 dark:hover:border-zinc-500'"
          >
            <component :is="'span'" class="flex items-center gap-2">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" :d="tab.icon" />
              </svg>
              {{ tab.label }}
            </component>
            <!-- Tab error indicator -->
            <span
              v-if="tabHasErrors(tab.id)"
              class="w-2 h-2 rounded-full bg-red-500 flex-shrink-0"
            ></span>
          </button>
        </nav>
      </div>

      <!-- Body (scrollable) -->
      <ModalBody>

        <!-- ─── TAB 1: Dados Pessoais ─── -->
        <div v-show="activeTab === 'personal'" class="p-7 space-y-6">

          <!-- Nome + Email -->
          <div>
            <p class="tab-section-title">Informações básicas</p>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormInput
                v-model="form.name"
                label="Nome completo"
                :icon="formIcons.user"
                placeholder="Digite o nome do usuário"
                required
                :error="errors.name || ''"
              />
              <FormInput
                v-model="form.email"
                label="E-mail"
                :icon="formIcons.mail"
                type="email"
                placeholder="usuario@email.com"
                required
                :error="errors.email || ''"
              />
              <FormInput
                v-model="form.user_doc"
                label="CPF"
                :icon="formIcons.idCard"
                placeholder="000.000.000-00"
                required
                :error="errors.user_doc || ''"
              />
              <FormInput
                v-model="phoneModel"
                label="Telefone"
                :icon="formIcons.phone"
                placeholder="(00) 00000-0000"
                :error="errors.phone || ''"
              />
            </div>
          </div>

          <!-- Senha -->
          <div>
            <p class="tab-section-title">
              Senha {{ isEditing ? '— deixe em branco para manter a atual' : '' }}
            </p>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormInput
                v-model="form.password"
                label="Senha"
                :icon="formIcons.lock"
                :type="showPassword ? 'text' : 'password'"
                placeholder="••••••••"
                :required="!isEditing"
                :error="errors.password || ''"
              >
              <template #trailing>
                <button type="button" class="text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300 transition"
                  :aria-label="showPassword ? 'Ocultar senha' : 'Mostrar senha'" @click="showPassword = !showPassword">
                  <svg v-if="!showPassword" class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                  </svg>
                  <svg v-else class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                  </svg>
                </button>
              </template>
              </FormInput>
              <FormInput
                v-model="form.password_confirmation"
                label="Confirmar senha"
                :icon="formIcons.lock"
                :type="showPasswordConfirm ? 'text' : 'password'"
                placeholder="••••••••"
                :required="!isEditing"
                :error="errors.password_confirmation || ''"
              >
              <template #trailing>
                <button type="button" class="text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300 transition"
                  :aria-label="showPasswordConfirm ? 'Ocultar senha' : 'Mostrar senha'" @click="showPasswordConfirm = !showPasswordConfirm">
                  <svg v-if="!showPasswordConfirm" class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                  </svg>
                  <svg v-else class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.75" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                  </svg>
                </button>
              </template>
              </FormInput>
            </div>
          </div>

          <!-- Info adicional -->
          <div>
            <p class="tab-section-title">Informações adicionais</p>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormInput
                v-model="form.professional_register"
                label="Registro profissional"
                :icon="formIcons.briefcase"
                placeholder="Ex.: CRM-12345, CREA-67890"
                :error="errors.professional_register || ''"
              />
              <FormInput
                v-model="form.voucher"
                label="Voucher"
                :icon="formIcons.ticket"
                placeholder="Código de voucher"
                :error="errors.voucher || ''"
              />
            </div>

          </div>
        </div>

        <!-- ─── TAB 2: Acesso & Permissões ─── -->
        <div v-show="activeTab === 'access'" class="p-7 space-y-6">

          <!-- mudar perfil/customer/tenant é uma migração, não uma edição simples -->
          <div
            v-if="isMigration"
            class="rounded-md border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-600/60 dark:bg-amber-900/20 dark:text-amber-100"
            role="alert"
            data-testid="user-migration-warning"
          >
            <p class="font-semibold">{{ t('users_manage.migration_banner_title') }}</p>
            <p class="mt-1">{{ t('users_manage.migration_banner_text') }}</p>
          </div>

          <!-- Perfil / Role -->
          <div>
            <p class="tab-section-title">Perfil de acesso</p>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormSelect
                :model-value="form.role"
                @update:model-value="setRole"
                :icon="formIcons.shield"
                label="Perfil / Role"
                :options="roleOptions"
                option-value="value"
                option-label="label"
                placeholder="Selecione um perfil"
                :required="true"
                :error="errors.role || ''"
              />

              <!-- Role badge preview -->
              <div class="flex items-start">
                <div v-if="form.role" class="h-[52px] px-3 flex items-center bg-white dark:bg-zinc-700 rounded-md shadow-sm w-full min-w-0">
                  <div class="flex items-center gap-3 min-w-0">
                    <div class="w-7 h-7 rounded-md flex items-center justify-center text-white text-xs font-bold flex-shrink-0"
                      :class="roleColors[form.role] || 'bg-zinc-500'">
                      {{ form.role.charAt(0) }}
                    </div>
                    <p class="min-w-0 truncate text-sm" :title="roleDescriptions[form.role] || ''">
                      <span class="font-semibold text-zinc-800 dark:text-zinc-100">{{ roleLabels[form.role] || form.role }}</span>
                      <span v-if="roleDescriptions[form.role]" class="text-xs text-zinc-500 dark:text-zinc-400"> — {{ roleDescriptions[form.role] }}</span>
                    </p>
                  </div>
                </div>
                <div v-else class="h-[52px] px-3 bg-white/60 dark:bg-zinc-700/50 rounded-md border border-dashed border-zinc-300 dark:border-zinc-600 w-full flex items-center justify-center">
                  <p class="text-xs text-zinc-400 dark:text-zinc-500">Selecione um perfil ao lado</p>
                </div>
              </div>
            </div>
          </div>

          <!-- Assinatura (só para quem assina certificado como instrutor/supervisor) -->
          <div v-if="canHaveSignature(form.role)" data-testid="signature-section">
            <p class="tab-section-title">{{ t('signature.title') }}</p>
            <SignatureUpload
              :preview="signaturePreview"
              :error="signatureErrorKey ? t(signatureErrorKey) : ''"
              :disabled="loading"
              @select="selectSignature"
              @clear="clearSignature"
            />
            <p class="mt-2 text-xs text-zinc-500 dark:text-zinc-400">{{ t('signature.kept_hint') }}</p>
          </div>

          <!-- Grupos -->
          <div v-if="groupsAvailable || groupsLoading" data-testid="groups-section">
            <FormMultiSelect
              v-model="form.groupIds"
              :icon="formIcons.users"
              label="Grupos"
              :options="groups"
              option-value="id"
              option-label="name"
              placeholder="Selecione os grupos"
              :searchable="true"
              :disabled="groupsLoading"
              :hint="groupsLoading ? 'Carregando grupos...' : (groups.length ? '' : 'Nenhum grupo cadastrado')"
              :error="errors.groups || ''"
            />
          </div>

          <!-- Escopo: para Director/Manager o tenant/customer é o próprio, preenchido pelo backend -->
          <p
            v-if="userScope"
            data-testid="user-scope-hint"
            class="text-xs text-zinc-500 dark:text-zinc-400 p-3 bg-white dark:bg-zinc-700/50 rounded-md shadow-sm"
          >
            {{ userScope === 'tenant' ? t('users_manage.scope_hint_tenant') : t('users_manage.scope_hint_customer') }}
          </p>

          <!-- o que o perfil escolhido admite de organização e cliente -->
          <p
            v-if="hierarchyHintKey"
            data-testid="user-hierarchy-hint"
            class="text-xs text-zinc-500 dark:text-zinc-400 p-3 bg-white dark:bg-zinc-700/50 rounded-md shadow-sm"
          >
            {{ t(hierarchyHintKey) }}
          </p>

          <!-- Organização e Cliente -->
          <div v-if="tenantFieldVisible || customerFieldVisible">
            <p class="tab-section-title">Organização e Cliente</p>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormSelect
                v-if="tenantFieldVisible"
                v-model="form.tenant_id"
                :icon="formIcons.globe"
                label="Organização"
                :options="tenantOptions"
                option-value="id"
                option-label="display_name"
                placeholder="Selecione uma organização"
                :searchable="true"
                :disabled="tenantsLoading || isEditing"
                :hint="tenantsLoading ? 'Carregando organizações...' : (isEditing ? 'A organização não pode ser alterada após a criação.' : '')"
                :error="errors.tenant_id || ''"
              />

              <FormSelect
                v-if="customerFieldVisible"
                v-model="form.customer_id"
                :icon="formIcons.building"
                label="Cliente vinculado"
                :required="customerRequired"
                :options="customerOptions"
                option-value="id"
                option-label="display_name"
                placeholder="Selecione um cliente"
                :searchable="true"
                :disabled="customersLoading"
                :hint="customersLoading ? 'Carregando clientes...' : ''"
                :error="errors.customer_id || ''"
              />
            </div>
          </div>
        </div>

        <!-- ─── TAB 3: Aprendizado (interesses + cursos) ─── -->
        <div v-show="activeTab === 'learning'" class="p-7 space-y-6">
          <p v-if="errors.courses" class="field-error">{{ errors.courses }}</p>

          <!-- Interesses -->
          <div>
            <p class="tab-section-title">Interesses</p>
            <div v-if="preferencesLoading" class="flex items-center gap-3 py-3 text-sm text-zinc-500">
              <svg class="animate-spin w-5 h-5 text-zinc-400" fill="none" viewBox="0 0 24 24">
                <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path>
              </svg>
              Carregando preferências...
            </div>
            <div v-else class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormMultiSelect
                v-model="form.selectedTrainingTypes"
                :icon="formIcons.academicCap"
                label="Tipos de interesse"
                :options="trainingTypes"
                option-value="value"
                option-label="label"
                placeholder="Selecione os tipos de interesse"
                :searchable="true"
                :hint="trainingTypes.length ? '' : 'Nenhum tipo de interesse disponível'"
              />
              <FormMultiSelect
                v-model="form.selectedEntityIds"
                :icon="formIcons.chip"
                label="Áreas"
                :options="entities"
                option-value="id"
                option-label="name"
                placeholder="Selecione as áreas"
                :searchable="true"
                :hint="entities.length ? '' : 'Nenhuma área disponível'"
              />
            </div>
          </div>

          <!-- Cursos -->
          <!-- Search to add courses -->
          <div>
            <p class="tab-section-title">Adicionar curso</p>
            <div ref="courseDropdownRef">
              <!-- Trigger button (matches FormSelect style) -->
              <button
                ref="courseButtonRef"
                type="button"
                @click="toggleCourseDropdown"
                class="course-search-button w-full flex items-center justify-between px-4 py-2.5 bg-white dark:bg-zinc-700 border rounded-md shadow-sm text-left transition-all duration-200 focus:outline-none"
                :class="showCourseDropdown
                  ? 'course-search-open'
                  : 'border-transparent'"
              >
                <span class="text-zinc-400 dark:text-zinc-400 text-sm">Buscar e adicionar cursos...</span>
                <svg
                  class="w-5 h-5 text-zinc-400 transition-transform duration-200 flex-shrink-0 ml-2"
                  :class="{ 'rotate-180': showCourseDropdown }"
                  fill="none" stroke="currentColor" viewBox="0 0 24 24"
                >
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              <!-- Dropdown via Teleport (outside overflow context) -->
              <Teleport to="body">
                <transition
                  enter-active-class="transition ease-out duration-100"
                  enter-from-class="transform opacity-0 scale-95"
                  enter-to-class="transform opacity-100 scale-100"
                  leave-active-class="transition ease-in duration-75"
                  leave-from-class="transform opacity-100 scale-100"
                  leave-to-class="transform opacity-0 scale-95"
                >
                  <div
                    v-if="showCourseDropdown"
                    ref="courseTeleportedRef"
                    :style="courseDropdownStyle"
                    class="fixed bg-white dark:bg-zinc-700 border border-zinc-200 dark:border-zinc-600 rounded-lg shadow-lg overflow-hidden"
                    style="z-index: 99999;"
                  >
                    <!-- Search input (matches FormSelect's searchable style) -->
                    <div class="p-2 border-b border-zinc-200 dark:border-zinc-600 bg-zinc-50 dark:bg-zinc-800/50">
                      <div class="relative">
                        <input
                          ref="courseSearchInputRef"
                          v-model="courseSearchQuery"
                          type="text"
                          placeholder="Buscar curso pelo nome..."
                          class="course-search-input w-full pl-9 pr-9 py-2 text-sm bg-white dark:bg-zinc-600 border border-zinc-300 dark:border-zinc-500 rounded-md focus:outline-none focus:ring-2 focus:border-transparent text-zinc-900 dark:text-zinc-50 placeholder-zinc-400"
                          @input="debouncedCourseSearch"
                          @click.stop
                        />
                        <svg class="absolute left-2.5 top-2.5 w-4 h-4 text-zinc-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                        </svg>
                        <div v-if="courseSearchLoading" class="absolute right-2.5 top-2.5">
                          <svg class="animate-spin w-4 h-4 text-zinc-400" fill="none" viewBox="0 0 24 24">
                            <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                            <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path>
                          </svg>
                        </div>
                      </div>
                    </div>

                    <!-- Results list -->
                    <div class="max-h-60 overflow-y-auto py-1 scrollbar-thin">
                      <button
                        v-for="course in filteredAvailableCourses"
                        :key="course.id"
                        type="button"
                        @click="addCourseToUser(course)"
                        class="w-full px-4 py-2.5 text-left text-sm transition-colors flex items-center justify-between gap-3 text-zinc-900 dark:text-zinc-50 hover:bg-zinc-50 dark:hover:bg-zinc-600/50"
                      >
                        <span class="truncate">{{ course.name }}</span>
                        <span class="text-xs text-zinc-500 dark:text-zinc-400 flex-shrink-0 bg-zinc-100 dark:bg-zinc-600 px-2 py-0.5 rounded">
                          R$ {{ Number(course.price || 0).toFixed(2) }}
                        </span>
                      </button>

                      <div v-if="courseSearchLoading && !filteredAvailableCourses.length"
                        class="px-4 py-6 text-center text-sm text-zinc-500 dark:text-zinc-300">
                        Buscando cursos...
                      </div>

                      <div v-if="!courseSearchLoading && courseSearchQuery.trim() && filteredAvailableCourses.length === 0"
                        class="px-4 py-8 text-center text-sm text-zinc-500 dark:text-zinc-300">
                        <svg class="mx-auto h-10 w-10 text-zinc-400 dark:text-zinc-500 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                            d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        Nenhum curso encontrado
                      </div>

                      <div v-if="!courseSearchLoading && !courseSearchQuery.trim()"
                        class="px-4 py-6 text-center text-sm text-zinc-400 dark:text-zinc-500">
                        Digite para buscar cursos disponíveis
                      </div>
                    </div>
                  </div>
                </transition>
              </Teleport>
            </div>
          </div>

          <!-- Enrolled courses list -->
          <div>
            <div class="flex items-center justify-between mb-3">
              <p class="tab-section-title !mb-0">Cursos vinculados</p>
              <span class="text-xs font-semibold text-zinc-500 dark:text-zinc-400 bg-zinc-100 dark:bg-zinc-700 px-2.5 py-1 rounded-full">
                {{ form.userCourses.length }}
                {{ form.userCourses.length === 1 ? 'curso' : 'cursos' }}
              </span>
            </div>

            <!-- Courses table -->
            <div v-if="form.userCourses.length > 0"
              class="bg-white dark:bg-zinc-800 rounded-md shadow-sm overflow-hidden">
              <!-- Header -->
              <div class="hidden md:grid grid-cols-[1fr_110px_120px_90px_44px] text-xs font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500 bg-zinc-50 dark:bg-zinc-700/60 px-4 py-2.5 border-b border-zinc-100 dark:border-zinc-700">
                <span>Curso</span>
                <span class="text-right">Preço</span>
                <span class="text-right pr-2">Valor pago</span>
                <span class="text-center">Concluído</span>
                <span></span>
              </div>

              <!-- Rows -->
              <div
                v-for="(uc, idx) in form.userCourses"
                :key="uc.course_id"
                class="flex flex-col md:grid md:grid-cols-[1fr_110px_120px_90px_44px] md:items-center gap-2 md:gap-0 px-4 py-3 border-b border-zinc-100 dark:border-zinc-700/60 last:border-b-0 hover:bg-zinc-50/50 dark:hover:bg-zinc-700/20 transition-colors"
              >
                <!-- Name -->
                <div class="flex items-center gap-2 min-w-0">
                  <div class="w-7 h-7 rounded bg-zinc-100 dark:bg-zinc-700 flex items-center justify-center flex-shrink-0">
                    <svg class="w-3.5 h-3.5 text-zinc-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                        d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                    </svg>
                  </div>
                  <div class="min-w-0">
                    <p class="text-sm font-medium text-zinc-800 dark:text-zinc-100 truncate">{{ uc.name }}</p>
                    <!-- Mobile: show price/paid inline -->
                    <p class="text-xs text-zinc-400 dark:text-zinc-500 md:hidden">
                      Preço: R$ {{ Number(uc.price || 0).toFixed(2) }}
                    </p>
                  </div>
                </div>

                <!-- Price (desktop only) -->
                <div class="hidden md:flex justify-end pr-4">
                  <span class="text-sm text-zinc-500 dark:text-zinc-400">
                    R$ {{ Number(uc.price || 0).toFixed(2) }}
                  </span>
                </div>

                <!-- Value paid -->
                <div class="flex items-center gap-2 md:justify-end md:pr-2">
                  <span class="text-xs text-zinc-500 md:hidden">Valor pago:</span>
                  <div class="relative">
                    <span class="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs text-zinc-400 pointer-events-none">R$</span>
                    <input
                      v-model="uc.value_paid"
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="0.00"
                      class="w-24 pl-7 pr-2 py-1.5 text-sm bg-white dark:bg-zinc-700 border border-zinc-300 dark:border-zinc-500 rounded-lg text-zinc-800 dark:text-zinc-100 focus:outline-none focus:ring-2 text-right transition"
                    />
                  </div>
                </div>

                <!-- Completed toggle -->
                <div class="flex items-center gap-2 md:justify-center">
                  <span class="text-xs text-zinc-500 md:hidden">Concluído:</span>
                  <button
                    type="button"
                    @click="uc.is_completed = !uc.is_completed"
                    class="relative inline-flex h-5 w-9 items-center rounded-full transition-colors focus:outline-none"
                    :class="uc.is_completed ? 'toggle-on' : 'bg-zinc-300 dark:bg-zinc-600'"
                    :title="uc.is_completed ? 'Concluído' : 'Em andamento'"
                  >
                    <span
                      class="inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition-transform"
                      :class="uc.is_completed ? 'translate-x-[18px]' : 'translate-x-0.5'"
                    ></span>
                  </button>
                  <span class="text-xs md:hidden" :class="uc.is_completed ? 'text-green-600 dark:text-green-400' : 'text-zinc-400'">
                    {{ uc.is_completed ? 'Sim' : 'Não' }}
                  </span>
                </div>

                <!-- Remove button -->
                <div class="flex md:justify-center">
                  <button
                    type="button"
                    @click="removeCourseFromUser(idx)"
                    class="p-1.5 text-zinc-400 hover:text-red-500 dark:hover:text-red-400 transition-colors rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20"
                    title="Remover curso"
                  >
                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                        d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                </div>
              </div>
            </div>

            <!-- Empty state -->
            <div v-else
              class="flex flex-col items-center justify-center gap-2 p-10 bg-white/60 dark:bg-zinc-800/60 rounded-md border-2 border-dashed" :class="errors.courses ? 'border-red-500' : 'border-zinc-300 dark:border-zinc-600'">
              <svg class="w-10 h-10 text-zinc-300 dark:text-zinc-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"
                  d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
              </svg>
              <p class="text-sm font-medium text-zinc-400 dark:text-zinc-500">Nenhum curso vinculado</p>
              <p class="text-xs text-zinc-400 dark:text-zinc-500">Use a busca acima para adicionar cursos ao usuário</p>
            </div>
          </div>
        </div>

        <!-- Feedback messages -->
        <div class="px-7 pb-4 space-y-3">
          <div v-if="errorMessage"
            class="flex items-start gap-3 text-red-700 dark:text-red-300 text-sm p-4 bg-red-50 dark:bg-red-900/20 rounded-lg border border-red-200 dark:border-red-800">
            <svg class="w-4 h-4 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            {{ errorMessage }}
          </div>
          <div v-if="successMessage"
            class="flex items-start gap-3 text-green-700 dark:text-green-300 text-sm p-4 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800">
            <svg class="w-4 h-4 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" />
            </svg>
            {{ successMessage }}
          </div>
        </div>
      </ModalBody>

      <!-- Footer -->
      <div class="flex items-center justify-between gap-3 px-7 py-4 border-t border-zinc-200 dark:border-zinc-600 bg-zinc-50 dark:bg-zinc-800/80 flex-shrink-0">
        <!-- Tab navigation shortcuts -->
        <div class="flex items-center gap-1">
          <button
            v-for="tab in tabs"
            :key="tab.id"
            @click="activeTab = tab.id"
            class="w-2 h-2 rounded-full transition-colors"
            :class="activeTab === tab.id ? 'dot-active' : 'bg-zinc-300 dark:bg-zinc-600 hover:bg-zinc-400 dark:hover:bg-zinc-500'"
          ></button>
        </div>

        <div class="flex items-center gap-3">
          <button
            @click="handleClose"
            :disabled="loading"
            class="px-5 py-2.5 bg-zinc-200 dark:bg-zinc-600 hover:bg-zinc-300 dark:hover:bg-zinc-500 text-zinc-800 dark:text-zinc-100 rounded-lg transition disabled:opacity-50 text-sm font-medium"
          >
            Cancelar
          </button>
          <button
            @click="requestSave"
            :disabled="loading"
            class="submit-button px-5 py-2.5 text-white rounded-lg transition disabled:opacity-50 text-sm font-medium flex items-center gap-2"
          >
            <svg v-if="loading" class="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
              <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
              <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"></path>
            </svg>
            {{ loading ? 'Salvando...' : isEditing ? 'Salvar alterações' : 'Criar usuário' }}
          </button>
        </div>
      </div>
    </div>

    <!-- confirmação explícita antes de migrar o usuário -->
    <ConfirmModal
      v-model="showMigrationConfirm"
      :title="t('users_manage.migration_title')"
      :confirm-text="t('users_manage.migration_confirm')"
      :cancel-text="t('users_manage.migration_cancel')"
      icon-type="warning"
      confirm-variant="danger"
      @confirm="confirmMigration"
      @cancel="cancelMigration"
    >
      <span class="block font-semibold text-zinc-900 dark:text-zinc-50">
        {{ t('users_manage.migration_lead') }}
      </span>
      <span
        v-for="change in migrationChanges"
        :key="change.field"
        class="mt-2 block"
        data-testid="user-migration-change"
      >
        <span class="font-medium">{{ t(change.labelKey) }}:</span>
        {{ change.from }} → <strong>{{ change.to }}</strong>
      </span>
      <span class="mt-3 block font-medium">{{ t('users_manage.migration_effects_title') }}</span>
      <span
        v-for="key in migrationEffectKeys"
        :key="key"
        class="mt-1 block"
        data-testid="user-migration-effect"
      >
        • {{ t(key) }}
      </span>
    </ConfirmModal>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount, nextTick } from 'vue'
import { useI18n } from 'vue-i18n'
import { useTenantColors } from '@/composables/useTenantColors'
import { useAuthStore } from '@/stores/auth.store'
import { useUserModal } from '@/composables/useUserModal'
import { useUserPermissions } from '@/composables/useUserPermissions'
import { FormInput, FormSelect, FormMultiSelect, SignatureUpload } from '@/components/forms'
import { canHaveSignature } from '@/lib/signatureImage'
import { formIcons } from '@/config/formIcons'
import ModalBody from '@/components/modals/ModalBody.vue'
import ConfirmModal from '@/components/modals/ConfirmModal.vue'
import { getCustomerRule, getTenantRule } from '@/config/userRoles'

const { primaryColor } = useTenantColors()

const props = defineProps({
  isOpen: { type: Boolean, default: false },
  user: { type: Object, default: null },
})

const emit = defineEmits(['close', 'saved'])

const { t } = useI18n()
const authStore = useAuthStore()
const { assignableRoles, showTenantField, showCustomerField, userScope } = useUserPermissions({ authStore })

const {
  activeTab,
  form,
  errors,
  loading,
  errorMessage,
  successMessage,
  showPassword,
  showPasswordConfirm,
  isEditing,
  tabHasErrors,
  customers,
  customersLoading,
  phoneModel,
  tenants,
  tenantsLoading,
  trainingTypes,
  entities,
  groups,
  groupsLoading,
  groupsAvailable,
  existingPreferences,
  preferencesLoading,
  signaturePreview,
  signatureErrorKey,
  selectSignature,
  clearSignature,
  availableCourses,
  courseSearchQuery,
  courseSearchLoading,
  showCourseDropdown,
  filteredAvailableCourses,
  debouncedCourseSearch,
  addCourseToUser,
  removeCourseFromUser,
  loadUserPreferences,
  handleClose,
  setRole,
  isMigration,
  migrationChanges,
  migrationEffectKeys,
  showMigrationConfirm,
  requestSave,
  confirmMigration,
  cancelMigration,
} = useUserModal({
  userRef: computed(() => props.user),
  isOpenRef: computed(() => props.isOpen),
  onSaved: () => emit('saved'),
  onClose: () => emit('close'),
  loadCustomers: showCustomerField,
  loadTenants: showTenantField,
  actorRole: computed(() => authStore.role),
})

// campos de organização conforme o perfil escolhido (espelha a hierarquia do backend).
const tenantFieldVisible = computed(
  () => showTenantField.value && getTenantRule(form.value.role) !== 'forbidden',
)
const customerFieldVisible = computed(
  () => showCustomerField.value && getCustomerRule(form.value.role) !== 'forbidden',
)
const customerRequired = computed(() => getCustomerRule(form.value.role) === 'required')
const HIERARCHY_HINTS = {
  admin: 'users_manage.hierarchy_hint_admin',
  director: 'users_manage.hierarchy_hint_director',
  manager: 'users_manage.hierarchy_hint_manager',
}
const hierarchyHintKey = computed(() => {
  if (!showTenantField.value && !showCustomerField.value) return ''
  return HIERARCHY_HINTS[String(form.value.role || '').toLowerCase()] || ''
})

// ─── DOM refs for dropdown positioning ───────────────────
const courseDropdownRef = ref(null)
const courseButtonRef = ref(null)
const courseTeleportedRef = ref(null)
const courseSearchInputRef = ref(null)
const courseDropdownStyle = ref({})

// ─── Tabs config ─────────────────────────────────────────
const tabs = [
  {
    id: 'personal',
    label: 'Dados Pessoais',
    icon: 'M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z',
  },
  {
    id: 'access',
    label: 'Acesso & Permissões',
    icon: 'M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z',
  },
  {
    id: 'learning',
    label: 'Aprendizado',
    icon: 'M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253',
  },
]

// ─── Role metadata ────────────────────────────────────────
const allRoles = [
  { value: 'Admin', label: 'Admin' },
  { value: 'Developer', label: 'Developer' },
  { value: 'Trainer', label: 'Instrutor' },
  { value: 'Student', label: 'Estudante' },
  { value: 'Manager', label: 'Manager' },
  { value: 'Director', label: 'Diretor' },
]

// Each role only offers the roles it may assign; when editing, the user's current
// role stays listed (so it is not blanked out), even if it could not be assigned.
const roleOptions = computed(() =>
  allRoles.filter((r) => assignableRoles.value.includes(r.value) || r.value === form.value.role),
)

const roleLabels = {
  Admin: 'Administrador',
  Developer: 'Desenvolvedor',
  Trainer: 'Instrutor',
  Student: 'Estudante',
  Manager: 'Gerente',
  Director: 'Diretor',
}

const roleDescriptions = {
  Admin: 'Gerencia usuários, conteúdos e configurações',
  Developer: 'Acesso total ao sistema e ferramentas dev',
  Trainer: 'Cria e gerencia categorias e cursos',
  Student: 'Acessa e conclui cursos disponíveis',
  Manager: 'Gerencia equipes e relatórios',
  Director: 'Visão executiva e aprovações',
}

const roleColors = {
  Admin: 'bg-red-500',
  Developer: 'bg-purple-600',
  Trainer: 'bg-blue-500',
  Student: 'bg-green-500',
  Manager: 'bg-amber-500',
  Director: 'bg-indigo-600',
}

// ─── Computed ─────────────────────────────────────────────
const tenantOptions = computed(() =>
  tenants.value.map((t) => ({ id: t.id, display_name: t.name || `Organização #${t.id}` })),
)

const customerOptions = computed(() => [
  { id: null, display_name: 'Sem vínculo' },
  ...customers.value.map((c) => ({
    id: c.id,
    display_name: c.company_alias || c.company_name || `Cliente #${c.id}`,
    tenant: c.tenant,
    company_alias: c.company_alias,
    company_name: c.company_name,
  })),
])

function updateCourseDropdownPosition() {
  if (!courseButtonRef.value) return
  const rect = courseButtonRef.value.getBoundingClientRect()
  const spaceBelow = window.innerHeight - rect.bottom
  const spaceAbove = rect.top
  const estimated = 320
  const openUpward = spaceBelow < estimated && spaceAbove > spaceBelow

  courseDropdownStyle.value = {
    top: openUpward ? `${rect.top - 8}px` : `${rect.bottom + 8}px`,
    left: `${rect.left}px`,
    width: `${rect.width}px`,
    transformOrigin: openUpward ? 'bottom center' : 'top center',
    ...(openUpward ? { transform: 'translateY(-100%)' } : {}),
  }
}

function toggleCourseDropdown() {
  if (!showCourseDropdown.value) {
    updateCourseDropdownPosition()
  }
  showCourseDropdown.value = !showCourseDropdown.value
}

function handleCourseClickOutside(event) {
  const insideButton = courseDropdownRef.value?.contains(event.target)
  const insideDropdown = courseTeleportedRef.value?.contains(event.target)
  if (!insideButton && !insideDropdown) {
    showCourseDropdown.value = false
    courseSearchQuery.value = ''
  }
}

function onCourseScrollOrResize() {
  if (showCourseDropdown.value) updateCourseDropdownPosition()
}

watch(showCourseDropdown, (open) => {
  if (open) {
    nextTick(() => courseSearchInputRef.value?.focus())
    window.addEventListener('scroll', onCourseScrollOrResize, true)
    window.addEventListener('resize', onCourseScrollOrResize)
  } else {
    window.removeEventListener('scroll', onCourseScrollOrResize, true)
    window.removeEventListener('resize', onCourseScrollOrResize)
  }
})

onMounted(() => {
  document.addEventListener('click', handleCourseClickOutside)
})

onBeforeUnmount(() => {
  document.removeEventListener('click', handleCourseClickOutside)
  window.removeEventListener('scroll', onCourseScrollOrResize, true)
  window.removeEventListener('resize', onCourseScrollOrResize)
})

// Data loading, save, preferences sync, and modal watchers are handled by useUserModal

// handleSave and handleClose are provided by useUserModal
</script>

<style scoped>
/* ── Header ──────────────────────────────────────── */
.modal-header {
  position: relative;
  background-color: v-bind('primaryColor');
}

.noise-overlay {
  position: absolute;
  inset: 0;
  background-image: url("data:image/svg+xml,%3Csvg width='100' height='100' xmlns='http://www.w3.org/2000/svg'%3E%3Cdefs%3E%3Cpattern id='grain' x='0' y='0' width='100' height='100' patternUnits='userSpaceOnUse'%3E%3Ccircle cx='25' cy='25' r='1.5' fill='rgba(255,255,255,0.04)'/%3E%3Ccircle cx='75' cy='25' r='1' fill='rgba(0,0,0,0.03)'/%3E%3Ccircle cx='50' cy='50' r='1.2' fill='rgba(255,255,255,0.03)'/%3E%3Ccircle cx='25' cy='75' r='1' fill='rgba(0,0,0,0.02)'/%3E%3Ccircle cx='75' cy='75' r='1.5' fill='rgba(255,255,255,0.04)'/%3E%3C/pattern%3E%3C/defs%3E%3Crect width='100' height='100' fill='url(%23grain)'/%3E%3C/svg%3E");
  pointer-events: none;
}

/* ── Tabs ────────────────────────────────────────── */
.tab-active {
  color: v-bind('primaryColor');
}

.dot-active {
  background-color: v-bind('primaryColor');
}

/* ── Fields ──────────────────────────────────────── */
.field-error {
  @apply text-red-600 dark:text-red-400 text-xs mt-1;
}

.tab-section-title {
  @apply text-xs font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500 mb-3;
}

/* ── Toggles ─────────────────────────────────────── */
.toggle-on {
  background-color: v-bind('primaryColor');
}

/* ── Course search dropdown (mirrors FormSelect) ─── */
.course-search-button.course-search-open {
  border-color: v-bind('primaryColor');
}

.course-search-input:focus {
  --tw-ring-color: v-bind('primaryColor');
  border-color: v-bind('primaryColor');
}

.scrollbar-thin::-webkit-scrollbar {
  width: 6px;
}
.scrollbar-thin::-webkit-scrollbar-track {
  @apply bg-zinc-100 dark:bg-zinc-800;
}
.scrollbar-thin::-webkit-scrollbar-thumb {
  @apply bg-zinc-300 dark:bg-zinc-600 rounded-full;
}
.scrollbar-thin::-webkit-scrollbar-thumb:hover {
  @apply bg-zinc-400 dark:bg-zinc-500;
}

/* ── Submit button ───────────────────────────────── */
.submit-button {
  background-color: v-bind('primaryColor');
}

.submit-button:hover:not(:disabled) {
  filter: brightness(0.9);
}

.dark .submit-button {
  filter: brightness(0.9);
}

.dark .submit-button:hover:not(:disabled) {
  filter: brightness(0.8);
}
</style>
