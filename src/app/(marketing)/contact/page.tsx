"use client";

import * as React from "react";
import { Mail, MessageSquare, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label, Textarea } from "@/components/ui/input";
import { toast } from "sonner";

export default function ContactPage() {
  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [message, setMessage] = React.useState("");
  const [sent, setSent] = React.useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.includes("@") || message.trim().length < 10) {
      toast.error("Please fill in your name, a valid email, and a message.");
      return;
    }
    setSent(true);
    toast.success("Message saved locally. Live email delivery is not enabled on this deployment.");
  };

  return (
    <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6 lg:px-8">
      <div className="mb-8 text-center">
        <p className="text-xs font-semibold uppercase tracking-wider text-primary mb-2">
          Contact
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-foreground">
          Get in touch
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Questions about ResumeLens or product feedback? Send us a note below.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MessageSquare className="h-4 w-4 text-primary" />
            Send a message
          </CardTitle>
          <CardDescription>
            Share your question or feedback below.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {sent ? (
            <div className="flex flex-col items-center py-8 text-center">
              <CheckCircle2 className="h-10 w-10 text-emerald-500 mb-3" />
              <p className="text-base font-semibold text-foreground">Thank you, {name}</p>
              <p className="mt-1 text-sm text-muted-foreground max-w-sm">
                Thanks for reaching out. Live email delivery isn&apos;t enabled on this deployment yet, so your message was validated locally and was not sent externally.
              </p>
              <Button variant="outline" className="mt-5" onClick={() => setSent(false)}>
                Send another message
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="contact-name">Name</Label>
                  <Input
                    id="contact-name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Alex Morgan"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="contact-email">Email</Label>
                  <Input
                    id="contact-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    required
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="contact-message">Message</Label>
                <Textarea
                  id="contact-message"
                  rows={5}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="How can we help?"
                  required
                />
              </div>
              <Button type="submit" className="w-full sm:w-auto">
                <Mail className="h-4 w-4" />
                Submit inquiry
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
