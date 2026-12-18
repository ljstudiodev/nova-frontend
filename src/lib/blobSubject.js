/**
 * O webhook do Azure grava no banco o `subject` do evento
 * (`/blobServices/default/containers/<container>/blobs/<path>`), que não é uma
 * URL carregável: o container é privado. Valores assim precisam de uma URL de
 * leitura (SAS). URLs completas e caminhos antigos (`/storage/...`) não.
 */
export const isBlobSubject = (value) => {
  const text = String(value ?? '')
  return /\/blobs\//.test(text) && !/^https?:\/\//i.test(text)
}

/** A leitura de mídia exige usuário logado: sem token, nem vale pedir (a API responderia 401). */
export const hasAuthToken = () => {
  try {
    return !!localStorage.getItem('auth_token')
  } catch {
    return false
  }
}
