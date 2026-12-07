import { pretty, render, Text, toPlainText } from "react-email";

import EmailLayout from "./layout.js";

type WelcomeUserProps = {
  name: string;
};

const WelcomeUser = ({ name }: WelcomeUserProps) => (
  <EmailLayout preview="Welcome to Typescript API Kit!">
    <Text className="text-[16px] m-0 leading-[24px]">Hi {name},</Text>

    <Text className="text-[16px] m-0 mt-[16px] leading-[24px]">
      Thank you for signing up! We're thrilled to have you on board.
    </Text>

    <Text className="text-[16px] m-0 mt-[16px] leading-[24px]">
      Your account has been successfully created. You can now sign in and start using the
      application.
    </Text>

    <Text className="text-[16px] m-0 mt-[24px] leading-[24px]">
      Best Regards,
      <br />
      Typescript API Kit Team
    </Text>
  </EmailLayout>
);

WelcomeUser.PreviewProps = {
  name: "John Doe",
} satisfies WelcomeUserProps;

export default WelcomeUser;

export const welcomeUserHtml = async (name: string) =>
  await pretty(await render(<WelcomeUser name={name} />));
export const welcomeUserText = async (name: string) => toPlainText(await welcomeUserHtml(name));
