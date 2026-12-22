import { useTranslation } from "react-i18next";
import { EditableListPage } from "../components/EditableListPage";
import { UserForm } from "../components/UserForm";
import { UserRow } from "../components/UserRow";
import type { ListRequests } from "../hooks/useEditableList";
import {
  createUser,
  deleteUser,
  getUsers,
  updateUser,
  type UserEntry,
  type UserInput,
} from "../services/user.service";

const REQUESTS: ListRequests<UserEntry, UserInput> = {
  load: getUsers,
  create: createUser,
  update: (user, values) => updateUser(user.id, values),
  remove: deleteUser,
  isUnchanged: (user, values) =>
    user.name === values.name && user.role === values.role && values.password === "",
};

export function UsersPage() {
  const { t } = useTranslation();
  return (
    <EditableListPage
      options={{
        ...REQUESTS,
        loadErrorMessage: t("users.loadError"),
        deleteErrorMessage: t("users.deleteError"),
      }}
      copy={{
        title: t("users.title"),
        description: t("users.description"),
        newLabel: t("users.new"),
        loading: t("users.loading"),
        emptyTitle: t("users.emptyTitle"),
        emptyDescription: t("users.emptyDescription"),
        emptyAction: t("users.emptyAction"),
      }}
      renderCreateForm={(handlers) => <UserForm {...handlers} submitLabel={t("users.add")} />}
      renderRow={(user, state) => <UserRow user={user} state={state} />}
    />
  );
}
